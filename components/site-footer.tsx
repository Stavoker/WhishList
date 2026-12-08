import Link from "next/link";

export function SiteFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="mt-auto bg-black text-white">
      <div className="page-wrap grid gap-10 py-12 md:grid-cols-3">
        <div>
          <p className="font-display text-3xl italic">Wish</p>
          <p className="mt-3 max-w-xs text-[12px] font-light leading-5 text-white/80">
            Вішліст для пари. Назва, посилання — і партнер бачить, що вам хочеться.
          </p>
        </div>
        <div>
          <p className="micro text-white/60">Магазин</p>
          <ul className="mt-4 space-y-2 text-[12px] font-light">
            <li>
              <Link href="/" className="hover:underline">
                Усе
              </Link>
            </li>
            <li>
              <Link href={signedIn ? "/account" : "/signup"} className="hover:underline">
                {signedIn ? "Акаунт" : "Створити акаунт"}
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="micro text-white/60">Акаунт</p>
          <ul className="mt-4 space-y-2 text-[12px] font-light">
            <li>
              <Link href="/login" className="hover:underline">
                Увійти
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:underline">
                Реєстрація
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
