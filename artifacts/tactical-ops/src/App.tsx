import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import OpsCenter from "@/pages/OpsCenter";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <OpsCenter />
    </QueryClientProvider>
  );
}

export default App;
