"""Download redistributable sources for the offline dictionary."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

SOURCES = {
    'kanjidic.gz': 'https://www.edrdg.org/kanjidic/kanjidic2.xml.gz',
    'parts.zip': 'https://www.edrdg.org/pub/Nihongo/kradzip.zip',
    'edict.gz': 'https://www.edrdg.org/pub/Nihongo/edict2.gz',
    'Unihan.zip': 'https://www.unicode.org/Public/17.0.0/ucd/Unihan.zip',
    'hanja.txt': 'https://raw.githubusercontent.com/libhangul/libhangul/master/data/hanja/hanja.txt',
}

def download(directory):
    directory.mkdir(parents=True, exist_ok=True)
    def fetch(item):
        name, url = item
        target = directory / name
        if target.exists():
            return
        with urlopen(Request(url, headers={'User-Agent': 'KanjiStudy-data/1.0'}), timeout=90) as response:
            payload = response.read()
        target.write_bytes(payload)
        print(name, len(payload), flush=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(fetch, SOURCES.items()))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', type=Path)
    download(parser.parse_args().directory)


