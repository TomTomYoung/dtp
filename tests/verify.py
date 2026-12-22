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
    def article_text():
        return page.evaluate('articleFrames(doc,doc.articles[0]).map(({f})=>f.text).join("")')
    def set_number(key,v):
        control=page.locator('[data-k="'+key+'"]')
        control.fill(str(v))
        control.blur()
    # Edit the entire story from the second page and grow before the next article.
    assert page.evaluate('doc.articles[0].auto')
    old_count=page.evaluate('doc.pages.length')
    page.locator('#articleNav button').last.click()
    click('editText')
    assert page.evaluate('document.querySelector("#edit").selectionStart===typeset(itemOf()).start && at===2')
    revised=story[:512]+'市場での聞き取り。'*200+story[512:]
    page.fill('#edit',revised);click('confirm')
    assert article_text()==revised and page.evaluate('doc.pages.length')>old_count
    click('undo');assert article_text()==story
    click('redo');assert article_text()==revised
    page.fill('[data-k="a.text"]','短縮した原稿。')
    assert article_text()=='短縮した原稿。' and page.evaluate('itemOf().text===""')
    page.locator('[data-k="a.text"]').blur()
    click('undo');assert article_text()==revised
    click('duplicate')
    assert page.evaluate('!articleFor(doc,itemOf())')
    click('undo')
    print('Live edit, growth, shrinkage, duplicate, undo and redo passed')
    click('file');click('new');page.select_option('#template','feature');click('confirm')
    feature=article_text()
    assert page.evaluate('doc.pages.length===3 && !audit(doc).length')
    page.evaluate('go(1,doc.articles[0].frames[1])')
    click('compare');assert page.locator('#variants canvas').count()==4
    page.select_option('#comparePage','2')
    page.locator('#variants label').nth(3).click();click('confirm')
    assert page.evaluate('articleFrames(doc,doc.articles[0]).every(({f})=>f.cols===3&&f.vertical)')
    click('undo');assert article_text()==feature
    set_number('a.indent',2);set_number('a.after',4)
    page.select_option('[data-k="f.font"]','sans')
    set_number('f.size',13)
    click('articleStyle')
    assert page.evaluate('articleFrames(doc,doc.articles[0]).every(({f})=>f.size===13&&f.font==="sans")')
    assert page.evaluate('!!articleLayouts.get(doc.articles[0]).remaining')
    click('export');click('confirm')
    assert page.locator('#log').inner_text().startswith('未配置')
    click('close')
    page.locator('[data-a^="articleMore:"]').click()
    assert article_text()==feature
    page.evaluate('go(1,doc.articles[0].frames[1])')
    wrapped='articleFrames(doc,doc.articles[0])[1].f.text'
    before=page.evaluate(wrapped)
    # Click the wrapped image through a selected text frame.
    sheet=page.locator('[data-page="1"]').bounding_box()
    page.mouse.click(sheet['x']+sheet['width']*.7,sheet['y']+sheet['height']*.27)
    assert page.evaluate('itemOf().wrap')
    set_number('f.h',20)
    assert page.evaluate(wrapped)!=before and article_text()==feature
    page.select_option('[data-k="f.fit"]','contain')
    set_number('f.h',64);wide=page.evaluate(wrapped)
    with page.expect_file_chooser() as fc:click('replace')
    fc.value.set_files({'name':'wide.png','mimeType':'image/png','buffer':page.screenshot(clip={'x':0,'y':0,'width':480,'height':100})})
    page.wait_for_function('Object.keys(doc.assets).length===1')
    assert article_text()==feature and page.evaluate(wrapped)!=wide
    saved_feature=download('save','linked.folio.json')
    page.set_input_files('#openInput',str(saved_feature))
    page.wait_for_function('at===0&&!sel')
    assert article_text()==feature
    page.wait_for_function('revision===savedRev')
    page.reload();page.wait_for_function('started')
    assert article_text()==feature
    page.evaluate('go(1,doc.articles[0].frames[1])')
    click('unlink');click('confirm')
    assert page.evaluate('!itemOf().text&&!articleFor(doc,itemOf())&&doc.articles[0].text')==feature
    click('link');page.select_option('#linkTarget',index=1);click('confirm')
    assert article_text()==feature
    click('doc');page.locator('[data-a^="articlePlace:"]').click()
    click('articleOrder');click('moveFrame:1:1');click('confirm')
    assert article_text()==feature
    click('remove');assert article_text()==feature
    print('Article comparison, paragraph settings, overflow, image resize/replacement, relinking, save and draft recovery passed')
    click('file');click('new');click('confirm')
    click('flow');page.uncheck('#linked');page.fill('#story',story);click('confirm')
    assert page.evaluate('!doc.articles')
    page.evaluate('go(0,doc.pages[0].items[0].id)')
    click('link');page.select_option('#linkPage','2')
    assert page.locator('#linkChoices label:visible').count()==1
    click('confirm')
    assert article_text()==story
    print('Independent pagination and opt-in linking of 1.0 threads passed')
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
