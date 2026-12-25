"""Audit each built-in Persian static text/attribute against each FA/EN catalog."""
import json
from pathlib import Path
from html.parser import HTMLParser
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PERSIAN = re.compile(r'[\u0600-\u06ff]')
ATTRS = {"placeholder","title","aria-label","alt","content"}
SKIP = {"script","style","noscript","code","pre"}

def normalized(value):
    return ' '.join(value.split())

class StaticText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.items = []
    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        if not self.skip:
            self.items.extend(normalized(value) for name,value in attrs
                              if name in ATTRS and value and PERSIAN.search(value))
    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skip=max(0,self.skip-1)
    def handle_data(self, data):
        if not self.skip and PERSIAN.search(data):
            self.items.append(normalized(data))

def load_catalog(file):
    code = ('const fs=require("node:fs"),vm=require("node:vm");'
            'const api={initialize:x=>process.stdout.write(JSON.stringify(x))};'
            'vm.runInNewContext(fs.readFileSync(process.argv[1],"utf8"),'
            '{window:{PokerI18n:api},PokerI18n:api});')
    return json.loads(subprocess.check_output(["node","-e",code,str(ROOT/file)], text=True))

def main():
    issues = []
    for html, catalog in [('index.html','offline-i18n.js'),('online-v2.html','online-i18n.js')]:
        parser=StaticText()
        parser.feed((ROOT/html).read_text(encoding='utf-8'))
        translations={normalized(fa):value for fa,value in load_catalog(catalog).items()}
        values = set(parser.items)
        missing = sorted(values-translations.keys())
        empty = sorted(k for k in values if k in translations and not translations[k].strip())
        persian = sorted(k for k in values if k in translations and PERSIAN.search(translations[k]))
        print(f"{html}: {len(values)} unique initial Persian interface strings; {len(values)-len(missing)} mapped")
        for label,items in [('MISSING', missing),('EMPTY', empty),('PERSIAN IN EN', persian)]:
            for item in items:
                issues.append((html,label,item))
                print(f"{label}: {item}")
    assert not issues, f"{len(issues)} catalog problems"
    print("Static catalog audit passed. Dynamic texts require the regression tests and manual bilingual smoke test.")

if __name__=='__main__':
    main()
