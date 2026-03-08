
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

    static async createDb(name: string, password?: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error("Invalid database name");
        const user = `user_${name}`;

        // Create User
        if (password) {
            await this.runPg(`psql -c "CREATE USER ${user} WITH PASSWORD '${password}';"`);
        } else {
            await this.runPg(`psql -c "CREATE USER ${user};"`);
        }

        // Create DB owned by user
        const { success, stderr } = await this.runPg(`createdb -O ${user} ${name}`);
        if (!success) {
            // Cleanup user if DB creation fails
            try { await this.runPg(`psql -c "DROP USER ${user};"`); } catch { }
            throw new Error(stderr);
        }

        // Revoke public access for security
        await this.runPg(`psql -d ${name} -c "REVOKE ALL ON SCHEMA public FROM PUBLIC;"`);
        await this.runPg(`psql -d ${name} -c "GRANT ALL ON SCHEMA public TO ${user};"`);

        return { success: true, user };
    }

    static async deleteDb(name: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error("Invalid database name");
        const user = `user_${name}`;

        const { success, stderr } = await this.runPg(`dropdb ${name}`);
        if (!success) throw new Error(stderr);

        // Cleanup User
        try { await this.runPg(`psql -c "DROP USER ${user};"`); } catch { }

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

export class RedisManager {
    static async runRedis(command: string) {
        // Use local plaintext port for management
        return await System.runRoot(`redis-cli ${command}`);
    }

    static async listInstances() {
        const { stdout } = await this.runRedis(`ACL LIST`);
        // Format: "user name on ... ~* +@all"
        return stdout.split('\n').filter((line: string) => line.startsWith('user ')).map((line: string) => {
            const parts = line.split(' ');
            return { name: parts[1], status: 'online' };
        }).filter((u: { name: string }) => u.name !== 'default');
    }

    static async createInstance(name: string, password: string) {
        if (!/^[a-zA-Z0-9_]+$/.test(name)) throw new Error("Invalid instance name");
        const cmd = `ACL SETUSER ${name} on >${password} ~* +@all`;
        const { success, stderr } = await this.runRedis(cmd);
        if (!success) throw new Error(stderr);
        return true;
    }

    static async deleteInstance(name: string) {
        const { success, stderr } = await this.runRedis(`ACL DELUSER ${name}`);
        if (!success) throw new Error(stderr);
        return true;
    }
}
