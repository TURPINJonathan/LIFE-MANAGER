import { SportBodyPage } from '@sport';
import { appTitle } from '@constants';

export function meta() {
  return [{ title: appTitle('Corps', 'Sport') }];
}

export default function SportBodyRoute() {
  return <SportBodyPage />;
}
