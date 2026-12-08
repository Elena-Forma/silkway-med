"""Fetch public official rates only; no visitor data is collected."""
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
import json, urllib.request, xml.etree.ElementTree as ET

target = Path(__file__).resolve().parents[1] / 'site/assets/rates.json'
today = datetime.now(ZoneInfo('Europe/Moscow')).strftime('%d/%m/%Y')
url = 'https://www.cbr.ru/scripts/XML_daily.asp?date_req=' + today
try:
    request = urllib.request.Request(url, headers={'User-Agent': 'SilkwayMed-Prototype/1.0'})
    with urllib.request.urlopen(request, timeout=25) as response:
        root = ET.fromstring(response.read(500000))
    rates = {'RUB': 1.0}
    for item in root.findall('Valute'):
        code = item.findtext('CharCode')
        if code in ('USD', 'CNY'):
            nominal = int(item.findtext('Nominal'))
            if nominal <= 0:
                raise ValueError('Invalid nominal')
            value = float(item.findtext('Value').replace(',', '.')) / nominal
            if not 0 < value < 1000000:
                raise ValueError('Invalid rate')
            rates[code] = value
    if set(rates) != {'USD', 'CNY', 'RUB'}:
        raise ValueError('Missing currency')
    data = {'date': datetime.strptime(root.attrib['Date'], '%d.%m.%Y').date().isoformat(),
            'rates': rates, 'source': 'Банк России', 'source_url': url,
            'fetched_at': datetime.now(timezone.utc).isoformat(), 'stale': False}
except (OSError, ValueError, ET.ParseError, KeyError, TypeError):
    data = json.loads(target.read_text())
    data['stale'] = True
    print('::warning::CBR unavailable; publishing dated fallback rates')
target.write_text(json.dumps(data, ensure_ascii=False, indent=2))
print('CBR rates date:', data['date'], 'fallback:', data['stale'])
