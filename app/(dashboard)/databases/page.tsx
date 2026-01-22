
import { listDatabases, createDatabase, deleteDatabase } from "@/app/actions";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, Trash2, Plus, Table, Upload } from "lucide-react";
import Link from "next/link";
import { CreateDatabaseDialog } from "@/components/create-database-dialog";
import { DeleteDatabaseDialog } from "@/components/delete-database-dialog";

export const dynamic = 'force-dynamic';

export default async function DatabasesPage() {
    const dbs = await listDatabases();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Databases</h1>
                    <p className="text-muted-foreground">Manage your PostgreSQL databases.</p>
                </div>
                <CreateDatabaseDialog />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {dbs.map((db: any) => (
                    <Card key={db.name} className="bg-white/5 border-white/10 overflow-hidden hover:border-white/20 transition-all">
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-2">
                                     <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                                         <Database className="w-5 h-5" />
                                     </div>
                                     <div>
                                         <CardTitle className="text-lg">{db.name}</CardTitle>
                                         <CardDescription className="font-mono text-xs">{db.owner} • {db.encoding}</CardDescription>
                                     </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="pb-4">
                             <div className="flex gap-2">
                                 <Link href={`/databases/${db.name}`} className="w-full">
                                    <Button variant="outline" size="sm" className="w-full bg-transparent border-white/10 hover:bg-white/10">
                                        <Table className="w-4 h-4 mr-2 text-muted-foreground" />
                                        Manage Tables
                                    </Button>
                                 </Link>
                             </div>
                        </CardContent>
                        <CardFooter className="pt-0 border-t border-white/5 bg-black/20 p-4 flex justify-between">
                            <span className="text-xs text-muted-foreground font-mono">postgres://.../{db.name}</span>
                            <DeleteDatabaseDialog dbName={db.name} />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        </div>
    );
}
