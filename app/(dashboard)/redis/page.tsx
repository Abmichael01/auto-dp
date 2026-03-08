import { listRedisInstances } from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { CreateRedisDialog } from "@/components/create-redis-dialog";
import { ServiceCard } from "@/components/service-card";
import { Zap, ShieldCheck, Globe } from "lucide-react";

export const dynamic = 'force-dynamic';

export default async function RedisPage() {
    const redis = await listRedisInstances();
    const serverIp = process.env.NEXT_PUBLIC_HOST_IP || "your-server-ip";

    return (
        <div className="space-y-12 max-w-7xl mx-auto pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/5 pb-8">
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-white group flex items-center gap-4">
                        Managed Redis
                        <Badge className="bg-red-500/10 text-red-500 border-red-500/20 px-3 py-0.5 text-[10px] uppercase tracking-widest font-bold">In-Memory</Badge>
                    </h1>
                    <p className="text-zinc-400 mt-2 max-w-2xl leading-relaxed text-sm">
                        High-performance Redis instances provisioned in seconds. Secured with <span className="text-white font-medium italic underline decoration-red-500/50 underline-offset-4">Native TLS encryption</span> on port 6380 for external access.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <CreateRedisDialog />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-12">
                <section className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 text-red-500">
                            <div className="p-1.5 bg-red-500/10 rounded-lg">
                                <Zap className="w-5 h-5 fill-current" />
                            </div>
                            <h2 className="text-xl font-bold text-white tracking-tight">Redis Cache Clusters</h2>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {redis.length === 0 ? (
                            <EmptyState icon={<Zap />} text="No Redis instances provisioned." />
                        ) : (
                            redis.map((r: any) => (
                                <ServiceCard 
                                    key={r.name} 
                                    name={r.name} 
                                    type="redis" 
                                    details="Redis v8.0 • Secured via TLS"
                                    uri={`rediss://default:${r.password || '••••••••'}@${serverIp}:${r.port || 6380}`}
                                />
                            ))
                        )}
                    </div>
                </section>
            </div>

            {/* Security Notice */}
            <div className="mt-12 p-6 rounded-3xl bg-zinc-950/50 border border-white/5 flex flex-col md:flex-row items-center gap-6 group hover:border-white/10 transition-colors">
                <div className="p-4 bg-red-500/10 rounded-2xl text-red-500 group-hover:scale-110 transition-transform">
                    <ShieldCheck className="w-8 h-8" />
                </div>
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-white">Redis TLS Protection</h3>
                    <p className="text-sm text-zinc-500 mt-1">
                        We utilize <b>Native TLS for Redis</b>. All external traffic is routed through an encrypted tunnel on <b>Port 6380</b>. 
                        Internal connections from your apps remain fast and secure on the local network.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-600 bg-black/50 px-3 py-1.5 rounded-full border border-white/5">
                    <Globe className="w-3 h-3" /> {serverIp}:6380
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
