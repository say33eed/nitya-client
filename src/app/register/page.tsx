import { AuthForm } from '@/components/auth-form';
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthForm mode="register" next={typeof next === 'string' ? next : undefined} />;
}
