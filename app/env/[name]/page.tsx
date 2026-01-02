import { getEnv, saveEnv } from '../../actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function EnvPage({ params }: { params: Promise<{ name: string }> }) {
    const { name } = await params;
    const envContent = await getEnv(name);

    async function save(formData: FormData) {
        'use server';
        const content = formData.get('content') as string;
        await saveEnv(name, content);
        redirect('/');
    }

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 font-sans text-foreground">
             <div className="w-full max-w-2xl space-y-6">
                <Link href="/" className="text-muted-foreground hover:text-foreground flex items-center gap-2 text-sm transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Dashboard
                </Link>

                <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
                    <CardHeader>
                        <CardTitle className="text-2xl">Environment Variables</CardTitle>
                        <CardDescription>
                            Editing .env for {name}. Usage: KEY=VALUE
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form action={save} className="space-y-4">
                            <textarea 
                                name="content" 
                                defaultValue={envContent}
                                className="w-full h-64 bg-black/50 border border-white/10 rounded-xl p-4 font-mono text-sm focus:outline-none focus:border-white/20 text-white resize-y"
                                spellCheck={false}
                            />
                            <Button type="submit" className="w-full rounded-full bg-white text-black hover:bg-white/90">
                                <Save className="w-4 h-4 mr-2" />
                                Save & Restart
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
