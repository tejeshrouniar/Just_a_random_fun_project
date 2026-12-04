import { ShatterProvider } from './ShatterContext';
import Layout from './Layout';

export default function ShatteredLayout() {
  return (
    <ShatterProvider>
      <Layout />
    </ShatterProvider>
  );
}
