import { HomeContent } from "@/components/HomeContent";

export default function HomePage() {
  // Static page, no session check
  return <HomeContent isLoggedIn={false} />;
}
