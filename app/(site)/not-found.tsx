import Link from 'next/link';
export default function NotFound() {
  return <div className="wrap list-frame"><header className="list-head"><h1>Nothing at this address</h1><p>The page may have been moved, unpublished, or never existed. <Link href="/">Return to the diary</Link> or <Link href="/search">search</Link>.</p></header></div>;
}
