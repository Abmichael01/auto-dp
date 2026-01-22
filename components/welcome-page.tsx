
"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Box, Cloud, Shield, Terminal, Zap } from "lucide-react";
import { ShinyButton } from "@/components/shiny-button";

export function WelcomePage() {
    return (
        <main className="min-h-screen w-full bg-[#030303] text-white flex flex-col items-center justify-center relative overflow-hidden selection:bg-green-500/30 py-12">

            {/* Ambient Background */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-green-500/5 blur-[120px] rounded-full animate-pulse opacity-50" />
                <div className="absolute bottom-[-20%] right-[20%] w-[500px] h-[500px] bg-purple-500/5 blur-[100px] rounded-full opacity-30" />
                <div className="absolute w-full h-full bg-[url('/grid.svg')] opacity-[0.03]" />
            </div>

            <div className="z-10 container max-w-5xl px-4 flex flex-col items-center text-center">

                {/* Hero Animation */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="relative group"
                >
                    <div className="absolute inset-0 bg-green-500 blur-2xl opacity-20 group-hover:opacity-30 transition-opacity duration-1000" />
                    <div className="relative border border-white/10 bg-white/5 backdrop-blur-sm rounded-2xl p-4 mb-12 shadow-2xl shadow-green-900/20">
                        <Terminal className="w-12 h-12 text-green-400" />
                    </div>
                </motion.div>

                {/* Main Heading */}
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent"
                >
                    Zero-Config <span className="text-white">Deployment</span>.
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                    className="text-lg md:text-xl text-zinc-400 max-w-2xl mb-12 leading-relaxed"
                >
                    The modern, self-hosted deployment platform for your VPS. <br className="hidden md:block" />
                    Push to Git, and we handle the rest. No terminal required.
                </motion.p>

                {/* Call to Action */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                >
                    <Link href="/setup">
                        <ShinyButton className="h-14 px-8 text-lg rounded-full group">
                            Initialize Platform
                            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                        </ShinyButton>
                    </Link>
                    <p className="mt-4 text-xs text-zinc-600 font-mono">
                        v1.0.0 • Open Source • Local & Secure
                    </p>
                </motion.div>

                {/* Features Grid */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.6 }}
                    className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 w-full"
                >
                    {[
                        { icon: Zap, title: "Instant Deploy", desc: "Git push to live in seconds with automated builds." },
                        { icon: Shield, title: "Auto SSL", desc: "Managed Nginx & Let's Encrypt certificates out of the box." },
                        { icon: Box, title: "Database Ready", desc: "Built-in SQLite/Postgres provisioning for your apps." }
                    ].map((feature, i) => (
                        <div key={i} className="p-6 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-colors text-left">
                            <feature.icon className="w-8 h-8 text-zinc-500 mb-4" />
                            <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                            <p className="text-sm text-zinc-500">{feature.desc}</p>
                        </div>
                    ))}
                </motion.div>

            </div>
        </main>
    );
}
