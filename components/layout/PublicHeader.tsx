import Image from "next/image";

export default function PublicHeader() {
  return (
    <header className="border-b border-white/20 bg-oaeg-red text-white">
      <div className="mx-auto flex max-w-[1920px] items-center justify-between gap-4 px-4 py-1 sm:px-6 lg:px-24">
        <a
          href="https://oaeg.lk"
          className="flex min-w-0 items-center gap-3 sm:gap-4"
        >
          <Image
            src="/images/oaeg-logo.png"
            alt="OAEG logo"
            width={60}
            height={60}
            className="h-[60px] w-[60px] shrink-0 object-contain"
          />

          <span className="font-[Arial,Helvetica,sans-serif] text-base leading-[1.5] font-semibold sm:text-[20px]">
            <span className="block">OLD ANANDIAN</span>
            <span className="block">ENGINEERS&apos; GUILD</span>
          </span>
        </a>

        <a
          href="mailto:oaegstudentchap@gmail.com"
          className="ml-auto inline-flex items-center gap-3 text-lg font-medium text-white no-underline hover:no-underline"
        >
          <i
            className="fa-regular fa-envelope"
            style={{ fontSize: "20px" }}
            aria-hidden="true"
          />

          <span>E-mail : oaegstudentchap@gmail.com</span>
        </a>
      </div>
    </header>
  );
}