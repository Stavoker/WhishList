import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function SiteFooter({ signedIn }: { signedIn: boolean }) {
  const text = copy(await getLocale());
  return (
    <footer className="mt-auto bg-black text-white">
      <div className="page-wrap grid gap-10 py-12 md:grid-cols-3">
        <div>
          <BrandMark className="font-display text-3xl italic leading-none text-white" />
          <p className="mt-3 max-w-xs text-[12px] font-light leading-5 text-white/80">
            {text.footerBlurb}
          </p>
        </div>
        <div>
          <p className="micro text-white/60">{text.shop}</p>
          <ul className="mt-4 space-y-2 text-[12px] font-light">
            <li>
              <Link href="/" className="hover:underline">
                {text.all}
              </Link>
            </li>
            <li>
              <Link href={signedIn ? "/account" : "/signup"} className="hover:underline">
                {signedIn ? text.account : text.createAccount}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="micro text-white/60">{text.account}</p>
          <ul className="mt-4 space-y-2 text-[12px] font-light">
            <li>
              <Link href="/login" className="hover:underline">
                {text.signIn}
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:underline">
                {text.register}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="page-wrap border-t border-white/20 py-4 text-[10px] font-light uppercase">
        Wish
      </div>
    </footer>
  );
}
