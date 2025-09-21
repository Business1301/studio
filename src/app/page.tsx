import AnalystDashboard from '@/components/analyst-dashboard';
import Header from '@/components/header';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 p-4 md:p-8">
        <AnalystDashboard />
      </main>
    </div>
  );
}
