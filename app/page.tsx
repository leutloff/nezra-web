import Image from "next/image";

export default function StartPage() {
  return (
    <main>
      <h1>
        <Image
          src="/icon/nezra-logo-wordmark.svg"
          alt="Nezra"
          width={1517}
          height={560}
          preload
          style={{ width: "15rem", height: "auto" }}
        />
      </h1>
      <h2>Plan charging for your small fleet</h2>
      <p>
        Nezra helps owners of small vehicle fleets plan electric vehicle
        charging and make a sound investment.
      </p>
    </main>
  );
}
