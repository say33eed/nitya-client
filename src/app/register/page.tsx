import { AuthForm } from '@/components/auth-form';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; oauthError?: string }>;
}) {
  const { next, oauthError } = await searchParams;
  return (
    <AuthForm
      mode="register"
      oauthError={typeof oauthError === 'string' ? oauthError : undefined}
      next={typeof next === 'string' ? next : undefined}
    />
  );
}
