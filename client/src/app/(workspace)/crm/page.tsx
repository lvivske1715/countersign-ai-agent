import { redirect } from 'next/navigation';
import { Links } from '@/config/paths';

export default function Page() {
  redirect(Links.crm.contacts);
}
