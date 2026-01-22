
import { PgManager } from '../lib/system';

async function main() {
    console.log("Testing PgManager.createDb...");
    const testDb = 'test_db_' + Date.now();
    try {
        console.log(`Creating ${testDb}...`);
        const result = await PgManager.createDb(testDb);
        console.log("Result:", result);
        
        console.log("Verifying existence...");
        const dbs = await PgManager.listDbs();
        const exists = dbs.find((d: any) => d.name === testDb);
        console.log("DB Exists:", !!exists);

        console.log("Cleaning up...");
        await PgManager.deleteDb(testDb);
        console.log("Deleted.");
    } catch (e: any) {
        console.error("❌ Error:", e);
    }
}

main();
