import { Mail } from "lucide-react";

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-md w-full text-center">
        <Mail className="w-14 h-14 text-blue-400 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Check your email</h1>
        <p className="text-slate-400 mb-4">
          A sign-in link has been sent to your VIT email address.
        </p>
        <p className="text-slate-500 text-sm">
          Click the link in the email to complete sign-in. It expires in 24 hours.
          <br />
          <br />
          Don&apos;t see it? Check your spam or promotions folder.
        </p>
      </div>
    </div>
  );
}
