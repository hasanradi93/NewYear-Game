// Which years are online beside the current one? All years share the letter, the card and the engine, so GitHub plays the games of
// these years again after every change. Prints one line for .github/workflows/browser-tests.yml, for example older=["2027"]
import { currentYear, publishedEditions } from '../../shared/configuration/editions.ts';

const older = publishedEditions.map(({ year }) => year).filter((year) => year !== currentYear);
console.log(`older=${JSON.stringify(older.map(String))}`);
