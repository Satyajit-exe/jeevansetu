import { Link } from "react-router-dom";
import { ShieldAlert, SearchX } from "lucide-react";
import { Button } from "@/components/Button";

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <ShieldAlert className="h-10 w-10 text-emergency-500" />
      <h1 className="text-lg font-bold text-gray-900">You don't have access to this page</h1>
      <Link to="/login">
        <Button>Back to login</Button>
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <SearchX className="h-10 w-10 text-gray-400" />
      <h1 className="text-lg font-bold text-gray-900">Page not found</h1>
      <Link to="/">
        <Button variant="outline">Go home</Button>
      </Link>
    </div>
  );
}
