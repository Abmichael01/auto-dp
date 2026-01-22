
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Shield, Key, Globe, Package, Check, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { savePlatformSettings } from "@/app/actions/settings";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const steps = [
    { id: 1, title: "Owner Key", description: "Set your master platform password", icon: Key },
    { id: 2, title: "Environment", description: "SSL email and global URLs", icon: Globe },
    { id: 3, title: "Foundations", description: "Essential packages & security", icon: Shield },
];

export function SetupWizard() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const [form, setForm] = useState({
        rootPassword: "",
        confirmPassword: "",
        sslEmail: "",
        appUrl: "",
        githubToken: "",
        hardenSecurity: true,
        commonPackages: ["python3", "nodejs", "pnpm", "gunicorn"]
    });

    const nextStep = () => {
        if (step === 1) {
            if (!form.rootPassword || form.rootPassword.length < 6) {
                toast.error("Password must be at least 6 characters");
                return;
            }
            if (form.rootPassword !== form.confirmPassword) {
                toast.error("Passwords do not match");
                return;
            }
        }
        setStep(s => s + 1);
    };

    const prevStep = () => setStep(s => s - 1);

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const res = await savePlatformSettings({
                appUrl: form.appUrl,
                sslEmail: form.sslEmail,
                githubToken: form.githubToken,
                rootPassword: form.rootPassword
            });

            if (res.success) {
                toast.success("Platform configured successfully!");
                router.push("/login");
            } else {
                toast.error("Setup failed: " + (res as any).error);
            }
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-xl w-full">
            <div className="flex justify-between mb-8 px-2">
                {steps.map((s) => (
                    <div key={s.id} className="flex flex-col items-center gap-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${step >= s.id ? "bg-green-500/20 border-green-500 text-green-500" : "bg-zinc-900 border-zinc-800 text-zinc-500"
                            }`}>
                            {step > s.id ? <Check className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
                        </div>
                        <span className={`text-[10px] uppercase tracking-widest ${step >= s.id ? "text-zinc-200" : "text-zinc-500"}`}>
                            {s.title}
                        </span>
                    </div>
                ))}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                >
                    <Card className="border-zinc-800 bg-zinc-950/50 backdrop-blur-xl">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold tracking-tight">{steps[step - 1].title}</CardTitle>
                            <CardDescription>{steps[step - 1].description}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {step === 1 && (
                                <div className="grid gap-4">
                                    <div className="grid gap-2">
                                        <Label>Platform Password</Label>
                                        <PasswordInput
                                            placeholder="••••••••"
                                            value={form.rootPassword}
                                            onChange={e => setForm({ ...form, rootPassword: e.target.value })}
                                            className="bg-zinc-900/50 border-zinc-800"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Confirm Password</Label>
                                        <PasswordInput
                                            placeholder="••••••••"
                                            value={form.confirmPassword}
                                            onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                                            className="bg-zinc-900/50 border-zinc-800"
                                        />
                                    </div>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="grid gap-4">
                                    <div className="grid gap-2">
                                        <Label>Public App URL (Optional)</Label>
                                        <Input
                                            placeholder="https://autodp.yourdomain.com"
                                            value={form.appUrl}
                                            onChange={e => setForm({ ...form, appUrl: e.target.value })}
                                            className="bg-zinc-900/50 border-zinc-800"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>SSL Admin Email</Label>
                                        <Input
                                            type="email"
                                            placeholder="admin@domain.com"
                                            value={form.sslEmail}
                                            onChange={e => setForm({ ...form, sslEmail: e.target.value })}
                                            className="bg-zinc-900/50 border-zinc-800"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>GitHub Personal Access Token (Optional)</Label>
                                        <PasswordInput
                                            placeholder="ghp_xxxxxxxxxxxx"
                                            value={form.githubToken}
                                            onChange={e => setForm({ ...form, githubToken: e.target.value })}
                                            className="bg-zinc-900/50 border-zinc-800"
                                        />
                                    </div>
                                </div>
                            )}

                            {step === 3 && (
                                <div className="grid gap-4">
                                    <div className="p-4 rounded-lg bg-green-500/5 border border-green-500/10 space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-green-500" />
                                            <span className="text-sm font-medium">Automatic Security Hardening</span>
                                        </div>
                                        <p className="text-xs text-zinc-500 ml-6">
                                            We will configure UFW firewall and basic SSH security during initialization.
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-lg bg-blue-500/5 border border-blue-500/10 space-y-3">
                                        <span className="text-sm font-medium">Common Dependencies</span>
                                        <div className="grid grid-cols-2 gap-2">
                                            {["Python 3", "Node.js", "PNPM", "Gunicorn", "Certbot", "Poetry"].map(p => (
                                                <div key={p} className="flex items-center gap-2">
                                                    <div className="w-4 h-4 rounded bg-blue-500 flex items-center justify-center text-[10px]">
                                                        <Check className="w-3 h-3 text-white" />
                                                    </div>
                                                    <span className="text-xs text-zinc-400">{p}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-between pt-4">
                                <Button
                                    variant="outline"
                                    onClick={prevStep}
                                    disabled={step === 1 || loading}
                                    className="border-zinc-800 hover:bg-zinc-900"
                                >
                                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                                </Button>

                                {step < 3 ? (
                                    <Button onClick={nextStep} className="bg-white text-black hover:bg-zinc-200">
                                        Next <ArrowRight className="w-4 h-4 ml-2" />
                                    </Button>
                                ) : (
                                    <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                                        Complete Setup
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
