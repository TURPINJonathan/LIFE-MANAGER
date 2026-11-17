import { SportRunPage } from '@sport';
import { appTitle } from '@constants';

export function meta() {
  return [{ title: appTitle('Course', 'Sport') }];
}

export default function SportRunRoute() {
  return <SportRunPage />;
}
