
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RepoPicker } from '@/components/repo-picker';
import { DeployConfig } from '@/components/deploy-config';
import { deployApp } from '@/app/actions';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface Repo {
    name: string;
    description: string;
    url: string;
    updatedAt: string;
    private: boolean;
}

export default function DeployPage() {
    const router = useRouter();
    const [step, setStep] = useState<'select' | 'configure'>('select');
    const [selectedRepo, setSelectedRepo] = useState<Repo | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSelectRepo = (repo: Repo) => {
        setSelectedRepo(repo);
        setStep('configure');
    };

    const handleBack = () => {
        setStep('select');
        setError("");
    };

    async function onSubmit(values: any) {
        if (!selectedRepo) return;

        setIsLoading(true);
        setError("");

        const formData = new FormData();
        formData.append('name', values.name);
        formData.append('repoUrl', selectedRepo.url);
        formData.append('preset', values.preset);
        if (values.subdirectory) formData.append('subdirectory', values.subdirectory);
        if (values.startCommand) formData.append('startCommand', values.startCommand);
        if (values.domain) formData.append('domain', values.domain);

        try {
            const result = await deployApp(null, formData);

            if (result.success) {
                router.push('/dashboard');
            } else {
                setError(result.message || "Something went wrong during deployment.");
                setIsLoading(false);
            }
        } catch (e: any) {
            setError(e.message || "A network error occurred.");
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col items-center justify-center p-4 max-w-4xl mx-auto w-full min-h-[80vh]">
            <div className="w-full space-y-8">
                {step === 'select' && (
                    <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                        <Link href="/" className="text-muted-foreground hover:text-white flex items-center gap-2 text-sm transition-colors w-fit mb-8 group">
                            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            Back to Dashboard
                        </Link>
                        <div className="flex justify-center">
                            <RepoPicker onSelect={handleSelectRepo} />
                        </div>
                    </div>
                )}

                {step === 'configure' && selectedRepo && (
                    <div className="flex justify-center">
                        <DeployConfig
                            repo={selectedRepo}
                            onBack={handleBack}
                            onSubmit={onSubmit}
                            isLoading={isLoading}
                            error={error}
                        />
                    </div>
                )}
            </div>

            {/* Background enhancement */}
            <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-black to-black opacity-50" />
        </div>
    );
}
