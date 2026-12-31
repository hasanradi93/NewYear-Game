"""Build shared/analytics/zones.json: which country a device time zone belongs to.

Usage: python -I tools/data/build-zones.py <folder that contains the tzdata package>
The time zone database is in the public domain.
"""
import json
import pathlib
import sys

root = pathlib.Path(sys.argv[1]) / 'tzdata' / 'zoneinfo'
zones = {}
for line in (root / 'zone.tab').read_text(encoding='utf-8').splitlines():
    if line and not line.startswith('#'):
        country, _, zone = line.split('\t')[:3]
        zones[zone] = country
links = []
for line in (root / 'tzdata.zi').read_text(encoding='utf-8').splitlines():
    if line.startswith('L '):
        _, target, alias = line.split()
        links.append((target, alias))
for _ in range(3):
    for target, alias in links:
        if target in zones and alias not in zones and not alias.startswith('Etc/'):
            zones[alias] = zones[target]
grouped = {}
for zone, country in sorted(zones.items()):
    grouped.setdefault(country, []).append(zone)
output = pathlib.Path('shared/analytics/zones.json')
output.write_text(json.dumps({k: '|'.join(v) for k, v in sorted(grouped.items())}, separators=(',', ':')), encoding='utf-8')
print(len(zones), 'zones in', len(grouped), 'countries,', output.stat().st_size, 'bytes')
