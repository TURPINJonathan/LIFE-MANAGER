import { SportPage } from '@sport';
import { appTitle } from '@constants';

export function meta() {
  return [{ title: appTitle('Sport') }];
}

export default function SportRoute() {
  return <SportPage />;
}
