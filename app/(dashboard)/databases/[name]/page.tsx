
import { getDatabaseTables } from "@/app/actions";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Database, Table as TableIcon } from "lucide-react";
import Link from "next/link";
import { DatabaseImport } from "@/components/database-import";
import { Badge } from "@/components/ui/badge";

export const dynamic = 'force-dynamic';

export default async function DatabaseDetailsPage({ params }: { params: Promise<{ name: string }> }) {
    const { name } = await params;
    const tables = await getDatabaseTables(name);

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/databases">
                    <Button variant="outline" size="icon" className="rounded-full w-8 h-8 border-white/10 bg-white/5 hover:bg-white/10">
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                </Link>
                <div>
                     <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
                     <p className="text-muted-foreground flex items-center gap-2 text-sm">
                        <Database className="w-3 h-3" /> PostgreSQL Database
                     </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 <div className="lg:col-span-2 space-y-6">
                     <Card className="bg-white/5 border-white/10">
                        <CardHeader>
                            <CardTitle>Tables</CardTitle>
                            <CardDescription>Relations found in public and other user schemas.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="rounded-md border border-white/10 overflow-hidden">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-white/5 text-muted-foreground font-medium border-b border-white/10">
                                        <tr>
                                            <th className="p-3">Schema</th>
                                            <th className="p-3">Name</th>
                                            <th className="p-3">Owner</th>
                                            <th className="p-3 text-right">Size</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {tables.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="p-8 text-center text-muted-foreground italic">No tables found</td>
                                            </tr>
                                        ) : (
                                            tables.map((table: any) => (
                                                <tr key={`${table.schema}.${table.name}`} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-3 font-mono text-muted-foreground">{table.schema}</td>
                                                    <td className="p-3 font-medium text-white flex items-center gap-2">
                                                        <TableIcon className="w-3 h-3 text-blue-400" />
                                                        {table.name}
                                                    </td>
                                                    <td className="p-3 text-muted-foreground">{table.owner}</td>
                                                    <td className="p-3 text-right font-mono text-xs">{table.size}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                     </Card>
                 </div>
                 
                 <div className="space-y-6">
                     <DatabaseImport dbName={name} />
                     
                     <Card className="bg-white/5 border-white/10">
                         <CardHeader>
                             <CardTitle>Connection Info</CardTitle>
                         </CardHeader>
                         <CardContent className="space-y-2">
                             <div className="space-y-1">
                                 <label className="text-xs text-muted-foreground uppercase">Internal</label>
                                 <div className="p-2 bg-black/50 rounded border border-white/10 font-mono text-xs break-all">
                                     postgres://postgres:password@localhost:5432/{name}
                                 </div>
                             </div>
                             <p className="text-xs text-muted-foreground mt-2">
                                 Use this connection string in your projects.
                             </p>
                         </CardContent>
                     </Card>
                 </div>
            </div>
        </div>
    );
}
