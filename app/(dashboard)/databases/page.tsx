import { listDatabases } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { CreateDatabaseDialog } from "@/components/create-database-dialog";
import { ServiceCard } from "@/components/service-card";
import { Globe, ShieldCheck, Database } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function DatabasesPage() {
    const dbs = await listDatabases();
    const serverIp = process.env.NEXT_PUBLIC_HOST_IP || "your-server-ip";

    return (
        <div className="space-y-12 max-w-7xl mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/5 pb-8">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-white group flex items-center gap-4">
                        PostgreSQL Clusters
                        <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 px-3 py-0.5 text-[10px] uppercase tracking-widest font-bold">Relational</Badge>
                    </h1>
                    <p className="text-zinc-400 mt-2 max-w-2xl leading-relaxed text-sm">
                        Enterprise-grade PostgreSQL databases provisioned in seconds. Secured with <span className="text-white font-medium italic underline decoration-blue-500/50 underline-offset-4">mandatory SSL/TLS encryption</span> on the default port 5432.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <CreateDatabaseDialog />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-12">
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-blue-400">
                            <div className="p-1.5 bg-blue-500/10 rounded-lg">
                                <Database className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-bold text-white tracking-tight">Active Databases</h2>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {dbs.length === 0 ? (
                            <EmptyState icon={<Database />} text="No PostgreSQL databases found." />
                        ) : (
                            dbs.map((db: any) => (
                                <ServiceCard
                                    key={db.name}
                                    name={db.name}
                                    type="postgres"
                                    details={`${db.username} • ${db.encoding || 'UTF-8'}`}
                                    uri={`postgres://${db.username}:${db.password || '••••••••'}@${serverIp}:5432/${db.name}?sslmode=require`}
                                    manageUrl={`/databases/${db.name}`}
                                />
                            ))
                        )}
                    </div>
                </section>
            </div>

            {/* Security Notice */}
            <div className="mt-12 p-6 rounded-3xl bg-zinc-950/50 border border-white/5 flex flex-col md:flex-row items-center gap-6 group hover:border-white/10 transition-colors">
                <div className="p-4 bg-green-500/10 rounded-2xl text-green-500 group-hover:scale-110 transition-transform">
                    <ShieldCheck className="w-8 h-8" />
                </div>
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-white">PostgreSQL Security</h3>
                    <p className="text-sm text-zinc-500 mt-1">
                        We enforce <b>hostssl rules</b> for all external PostgreSQL connections. 
                        Unencrypted traffic is automatically rejected at the database level. Each database is isolated with its own unique user and role.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 bg-black/50 px-3 py-1.5 rounded-full border border-white/5">
                    <Globe className="w-3 h-3" /> {serverIp}:5432
                </div>
            </div>
        </div>
    );
}

function EmptyState({ icon, text }: { icon: React.ReactNode, text: string }) {
    return (
        <div className="col-span-full py-20 text-center border border-dashed border-white/5 rounded-3xl bg-zinc-950/30">
            <div className="inline-flex p-4 bg-white/5 rounded-2xl text-zinc-600 mb-4">
                {icon}
            </div>
            <p className="text-zinc-500 text-sm font-medium">{text}</p>
        </div>
    );
}
