"""Optional offline UI checks. All WebHID devices are simulated before page load."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
MOCK = """
const meter = new EventTarget();
Object.assign(meter, {
  // Match the private bench identity inside this test only.
  vendorId:0x1209, productId:1, opened:false,
  collections:[{usagePage:0xff45,usage:1,children:[],featureReports:[],outputReports:[],
    inputReports:[{reportId:0,items:[{reportSize:8,reportCount:48}]}]}],
  async open(){this.opened=true}, async close(){this.opened=false}
});
const fake = Object.assign(new EventTarget(), {
  async getDevices(){return []}, async requestDevice(){return [meter]}
});
Object.defineProperty(navigator,'hid',{value:fake,configurable:true});
window.feedTestReport=(seq,n=0)=>{
  const bytes=Uint8Array.of(69,84,1,seq,16,42,n,...Array(41).fill(0));
  const event=Object.assign(new Event('inputreport'),{
    reportId:0, device:meter,data:new DataView(bytes.buffer)
  });
  meter.dispatchEvent(event);
};
"""

def smoke(browser, width, height):
    context=browser.new_context(viewport={"width":width,"height":height},offline=True)
    context.add_init_script(MOCK)
    page=context.new_page()
    page.set_default_timeout(8000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith(("https:", "http:")) else None)
    page.goto((ROOT/"ETHER-v2.html").as_uri())
    def narrow():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    def check(css, text):
        expect(page.locator(css)).to_have_text(text)
    def click(selector):
        page.locator(selector).click()
    def choose(file):
        with page.expect_file_chooser() as opened:
            click("#loadFile")
        opened.value.set_files(file)
    check("#status","Offline")
    narrow()
    choose(ROOT/"examples/first-session.csv")
    check("#sweep","1,534")
    check("#gap","0")
    check("#alertCount","0")
    narrow()
    click("#showSweeps")
    check("#sxTotal","593")
    click("#peakHit")
    check("#sweepName","Sweep #1,304")
    narrow()
    click("#showLearn")
    narrow()
    click("#showMonitor")
    click("#play")
    check("#status","Playing")
    click("#play")
    check("#status","Replay")
    click("#exitReplay")
    check("#sweep","0")
    choose(ROOT/"examples/step-change.csv")
    check("#sweep","396")
    page.eval_on_selector("#seek","el => {el.value=349; el.dispatchEvent(new Event('input'))}")
    check("#sweep","349")
    expect(page.locator("#incident")).to_contain_text("2452 MHz increased")
    click("#exitReplay")
    check("#alertCount","0")
    choose({"name":"bogus.csv","mimeType":"text/csv","buffer":b"wrong,header"})
    expect(page.locator("#toast")).to_contain_text("42 frequency columns")
    check("#status","Offline")
    click("#connect")
    check("#status","Starting")
    page.evaluate("() => {for (const seq of [254,255,0,0,2]) feedTestReport(seq,2)}")
    check("#status","Live")
    check("#sweep","4")
    check("#gap","1")
    page.evaluate("() => feedTestReport(3,17)")
    check("#status","Sensor fault")
    check("#sweep","4")
    with TemporaryDirectory() as temp:
        with page.expect_download() as event:
            click("#export")
        csv=Path(temp)/"test.csv"
        event.value.save_as(csv)
        assert len(csv.read_text().splitlines())==5
        choose(csv)
        check("#status","Replay")
        check("#gap","1")
        click("#showHistory")
        expect(page.locator("#historyView")).to_be_visible()
        narrow()
    # Check the optional replay bundle after running node tools/build-demo.mjs.
    demo=ROOT/"dist/index.html"
    if demo.exists():
        page.goto(demo.as_uri())
        check("#sampleName","Real recording")
        expect(page.locator("#demoSource")).to_have_attribute("href","https://github.com/jimiplouffe/ether")
        expect(page.locator("#showMonitor")).to_have_attribute("aria-pressed","true")
        expect(page.locator("#speed")).to_have_value("1")
        click("#showSweeps")
        check("#sxTotal","593")
        click("#peakHit")
        check("#sweepName","Sweep #1,304")
        expect(page.locator("#connect")).to_be_hidden()
        narrow()
        click("#exitReplay")
        check("#sampleName","Synthetic alert")
        expect(page.locator("#incident")).to_contain_text("2452 MHz increased")
        narrow()
        click("#exitReplay")
        check("#sweep","1,534")
        expect(page.locator("#showMonitor")).to_have_attribute("aria-pressed","true")
        expect(page.locator("#speed")).to_have_value("1")
        click("#play")
        check("#status","Playing")
        click("#play")
        check("#status","Replay")
        narrow()
        print(f"PASS {width}×{height} · replay bundle, switch samples, play and pause")
    context.close()
    assert not errors,errors
    print(f"PASS {width}×{height} · playback, layout, simulated WebHID, export and history")

if __name__=="__main__":
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=os.getenv("ETHER_CHROMIUM") or None)
        try:
            for size in ((1366,900),(390,844),(320,720)):
                smoke(browser,*size)
        finally:
            browser.close()
