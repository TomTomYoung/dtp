"""Release checks for the offline editor. No hosted URLs or real credentials are used."""
from pathlib import Path
import sys
import tempfile, json, zipfile, os, shutil, xml.etree.ElementTree as ET
import fitz
from urllib.parse import urlsplit
from posixpath import normpath
from io import BytesIO

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'reports'
OUT.mkdir(exist_ok=True)
def test_epub(file,kind):
    with zipfile.ZipFile(file) as z:
        assert z.testzip() is None
        assert z.infolist()[0].filename=='mimetype'
        assert z.infolist()[0].compress_type==0 and z.read('mimetype')==b'application/epub+zip'
        names=set(z.namelist())
        assert 'META-INF/container.xml' in names
        for name in names:
            if not name.endswith(('.xml','.xhtml','.opf')): continue
            root=ET.fromstring(z.read(name))
            for el in root.iter():
                for attr in ('src','href'):
                    val=el.get(attr)
                    if val: assert normpath('EPUB/'+val) in names, (name,val)
        opf=ET.fromstring(z.read('EPUB/package.opf'))
        manifest={item.get('id'):item for item in opf.find('{*}manifest')}
        assert len([m for m in manifest.values() if m.get('properties')=='cover-image'])==1
        spine=opf.find('{*}spine')
        assert len(spine)==8
        assert all(r.get('idref') in manifest for r in spine)
        assert (spine.get('page-progression-direction')=='rtl')==(kind=='vertical')
        assert len(ET.fromstring(z.read('EPUB/nav.xhtml')).findall('.//{*}nav')[0].findall('.//{*}a'))==8
        if kind=='fixed':
            assert b'viewport' in z.read('EPUB/p3.xhtml')
            assert b'pre-paginated' in z.read('EPUB/package.opf')
        else: assert '朝一番の船に乗った' in z.read('EPUB/p3.xhtml').decode()
    print('Validated EPUB',kind,file.stat().st_size)
def test_pdf(file,mode):
    with fitz.open(file) as doc:
        w,h,count={'none':(148,210,8),'print':(154,216,8),'kdp':(151.175,216.35,7),'interior':(148,210,7)}[mode]
        assert len(doc)==count
        for page in doc:
            assert abs(page.rect.width*25.4/72-w)<.003 and abs(page.rect.height*25.4/72-h)<.003
            assert len(page.get_images())==1
            pix=page.get_pixmap(matrix=fitz.Matrix(.2,.2))
            assert len(set(pix.samples))>20
            if mode=='print':assert abs(page.trimbox.width*25.4/72-148)<.003
    print('Validated PDF',mode,count,w,h)

if '--formats' in sys.argv:
    with fitz.open(OUT/'wrap.pdf') as wrap:
        assert len(wrap)==1 and abs(wrap[0].rect.width*25.4/72-310.75)<.003
        assert abs(wrap[0].rect.height*25.4/72-216.35)<.003
    with zipfile.ZipFile(OUT/'manuscript.epub') as z:
        assert 'EPUB/p2.xhtml' not in z.namelist()
        assert '朝の光を待っている。'*400 in z.read('EPUB/p1.xhtml').decode()
    print('Validated paperback cover and continuous reflow text')
    for mode in ('none','print','interior','kdp'):test_pdf(OUT/(mode+'.pdf'),mode)
    for kind in ('flow','vertical','fixed'):test_epub(OUT/(kind+'.epub'),kind)
    with zipfile.ZipFile(OUT/'web.zip') as z:assert z.read('index.html')==(OUT/'viewer.html').read_bytes()
    print('PASS')
    sys.exit(0)
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(7500)
    def click(key):page.locator('[data-a="'+key+'"]:visible').first.click()
    def download(key,name):
        with page.expect_download(timeout=45000) as event:click(key)
        file=OUT/name
        event.value.save_as(file)
        page.wait_for_function('!busy')
        return file
    page.goto((ROOT/'index.html').as_uri())
    page.wait_for_selector('.sheet')
    assert page.locator('.sheet').count()==2
    assert page.locator('#preflight').inner_text()=='問題なし'
    assert int(page.locator('#zoom').inner_text()[:-1])>30
    page.evaluate('validate(doc)')
    saved=download('save','saved.json')
    assert len(json.loads(saved.read_text())['pages'])==8
    print('Initial document validated')
    for mode in ('none','print','kdp','interior'):
        click('export')
        page.select_option('#trim',mode)
        if mode!='kdp':page.select_option('#dpi','150')
        test_pdf(download('confirm',mode+'.pdf'),mode)
    for kind in ('flow','fixed','vertical'):
        click('export');click('out:epub')
        page.select_option('#epubType',kind)
        test_epub(download('confirm',kind+'.epub'),kind)
    click('export');click('out:web')
    site=download('confirm','viewer.html')
    web=browser.new_page()
    web.goto(site.as_uri())
    assert web.locator('figure:visible').count()==1
    web.click('#next');assert web.locator('output').inner_text()=='2 / 8'
    web.keyboard.press('ArrowRight');assert web.locator('output').inner_text()=='3 / 8'
    web.click('#zoom');assert web.locator('main.zoom').count()==1
    web.close()
    click('export');click('out:web');page.select_option('#webType','zip')
    with zipfile.ZipFile(download('confirm','web.zip')) as z:
        assert z.read('index.html')==site.read_bytes()
    print('Offline web reader and ZIP validated')
    click('export');click('out:img')
    png=download('confirm','page.png')
    assert png.read_bytes().startswith(b'\x89PNG')
    click('export');click('out:img');page.select_option('#picture','cover')
    jpg=download('confirm','cover.jpg')
    assert jpg.read_bytes().startswith(b'\xff\xd8')
    click('preview');click('next');assert '4 – 5' in page.locator('#numbers').inner_text()
    page.keyboard.press('Escape')
    click('page:1');click('text')
    page.fill('#panel textarea','小さな見出し')
    page.locator('#panel textarea').blur()
    click('vertical')
    assert page.evaluate('itemOf().vertical')
    click('undo');assert not page.evaluate('itemOf().vertical')
    click('redo');assert page.evaluate('itemOf().vertical')
    click('duplicate');click('remove')
    page.set_input_files('#imgInput',str(jpg))
    page.wait_for_function('itemOf()?.type==="image"')
    click('fill')
    assert page.evaluate('itemOf().x')==-3
    project=download('save','image.folio.json')
    assert len(json.loads(project.read_text())['assets'])==1
    click('addPage')
    assert page.evaluate('doc.pages.length')==9
    page.set_input_files('#openInput',str(project))
    page.wait_for_function('doc.pages.length===8 && at===0')
    page.wait_for_function('revision===savedRev')
    page.reload()
    page.wait_for_function('started')
    assert page.evaluate('Object.keys(doc.assets).length===1')
    click('file');click('new');page.select_option('#template','novel');click('confirm')
    assert page.evaluate('doc.rtl')
    click('flow')
    story='いつか海へ行こう。空が晴れて、鳥が鳴いた。「いい天気だね」と、彼は言った。\n'*145
    page.fill('#story',story);page.fill('#columns','2')
    click('confirm')
    assert page.evaluate('doc.pages.length>3')
    assert page.evaluate('doc.pages.slice(1).map(p=>p.items[0].text).join("")')==story
    assert page.evaluate('doc.pages.slice(1).every(p=>!typeset(p.items[0]).overflow)')
    print('Text, image import, undo, save, recovery and automatic pagination validated',page.evaluate('doc.pages.length'))
    page.set_input_files('#openInput',str(saved))
    page.wait_for_function('doc.pages.length===8 && doc.cover')
    click('page:2');click('order')
    before=page.evaluate('reading(pageOf()).map(f=>f.id)')
    click('rank:0:1');click('confirm')
    assert page.evaluate('reading(pageOf()).map(f=>f.id)')==[before[1],before[0]]+before[2:]
    click('page:1')
    sheet=page.locator('[data-page="1"]').bounding_box()
    x=sheet['x']+sheet['width']*.32;y=sheet['y']+sheet['height']*.18
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+31,y+23,steps=5);page.mouse.up()
    assert page.evaluate('itemOf().x>16')
    assert page.evaluate('validate(doc).pages.length')==8
    click('undo')
    # No live GitHub writes. Exercise the create-only request in an intercepted browser.
    sent=[]
    def intercept(route):
        sent.append((route.request.url,route.request.method,route.request.post_data))
        route.fulfill(status=201,content_type='application/json',body='{}')
    page.route('https://api.github.com/**',intercept)
    click('export');click('out:web');page.select_option('#webType','publish')
    page.fill('#repo','example/books');page.fill('#slug','sea');click('confirm')
    page.fill('#access','offline-test-only');click('confirm')
    page.wait_for_selector('text=投稿しました')
    assert len(sent)==1 and sent[0][0].endswith('/repos/example/books/contents/sea/index.html') and sent[0][1]=='PUT'
    assert 'sha' not in json.loads(sent[0][2])
    assert 'offline-test-only' not in page.evaluate('JSON.stringify(doc)')
    print('GitHub upload confirmation and create-only PUT validated with a mock')
    assert not errors,errors
    browser.close()
    print('PASS')
