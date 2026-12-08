import Link from "next/link";

const chapters = [
  {
    index: "01",
    title: "Акаунт",
    text: "Ім’я, пошта і пароль. Акаунт можна видалити в будь-який момент.",
  },
  {
    index: "02",
    title: "Пара",
    text: "Один код на двох. Кожен бачить бажання іншого.",
  },
  {
    index: "03",
    title: "Бажання",
    text: "Назва і посилання. Річ з’являється у вітрині, як у магазині.",
  },
];

export function Landing() {
  return (
    <>
      <section className="page-wrap flex flex-col items-center px-6 py-20 text-center md:py-28">
        <p className="micro text-[#757575]">Нова колекція</p>
        <h1 className="mt-4 font-display text-7xl italic leading-none md:text-8xl">
          Wish
        </h1>
        <p className="mt-6 text-[15px] font-light">Вішліст для двох.</p>
        <p className="mt-3 max-w-sm text-[13px] font-light leading-6 text-[#555555]">
          Додавайте речі, які хочете. Партнер відкриває список і знає, що подарувати.
        </p>
        <div className="mt-10 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
          <Link href="/signup" className="btn-primary">
            Створити акаунт
          </Link>
          <Link href="/login" className="btn-secondary">
            Увійти
          </Link>
        </div>
      </section>
      <section className="grid grid-cols-1 gap-3 px-3 pb-16 md:grid-cols-3 md:px-5">
        {chapters.map((chapter) => (
          <Link
            key={chapter.index}
            href="/signup"
            className="flex aspect-[4/5] flex-col justify-between bg-[#f2f2f2] p-6 md:aspect-[3/4]"
          >
            <span className="font-display text-5xl italic">{chapter.index}</span>
            <span>
              <span className="block text-[13px] font-light uppercase">
                {chapter.title}
              </span>
              <span className="mt-2 block max-w-xs text-[12px] font-light leading-5 text-[#555555]">
                {chapter.text}
              </span>
            </span>
          </Link>
        ))}
      </section>
    </>
  );
}
