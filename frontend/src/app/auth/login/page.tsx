import Link from 'next/link';
import { LoginForm } from './login-form';

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-12">
      <LoginForm />
      <p className="mt-8 text-center text-sm text-zinc-600">
        <Link className="underline-offset-4 hover:underline" href="/">
          Back to home
        </Link>
      </p>
    </div>
  );
}
