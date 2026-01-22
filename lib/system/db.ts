
import { System } from './core';

export class PgManager {
    static async runPg(command: string) {
        return await System.runRoot(`sudo -u postgres /usr/bin/${command}`);
    }

    static async listDbs() {
        const cmd = `psql -t -A -c "SELECT datname, pg_catalog.pg_get_userbyid(datdba), pg_encoding_to_char(encoding) FROM pg_database WHERE datistemplate = false;"`;
        const { stdout } = await this.runPg(cmd);
        return stdout.split('\n').filter(Boolean).map((line: string) => {
            const [name, owner, encoding] = line.split('|');
            return { name, owner, encoding };
        });
    }

    static async createDb(name: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error("Invalid database name");
        const { success, stderr } = await this.runPg(`createdb ${name}`);
        if (!success) throw new Error(stderr);
        return true;
    }

    static async deleteDb(name: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error("Invalid database name");
        const { success, stderr } = await this.runPg(`dropdb ${name}`);
        if (!success) throw new Error(stderr);
        return true;
    }

    static async getTables(dbName: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error("Invalid database name");
        const cmd = `psql -d ${dbName} -t -A -c "SELECT schemaname, tablename, tableowner, pg_size_pretty(pg_total_relation_size(quote_ident(tablename))) FROM pg_tables WHERE schemaname != 'pg_catalog' AND schemaname != 'information_schema';"`;
        const { stdout } = await this.runPg(cmd);
        return stdout.split('\n').filter(Boolean).map((line: string) => {
            const [schema, name, owner, size] = line.split('|');
            return { schema, name, owner, size };
        });
    }

    static async importDump(dbName: string, filePath: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(dbName)) throw new Error("Invalid database name");
        const { success, stderr } = await this.runPg(`psql -d ${dbName} -f ${filePath}`);
        if (!success) throw new Error(stderr);
        return true;
    }
}
