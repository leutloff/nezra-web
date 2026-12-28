import Image from "next/image";

import type { Industry } from "../lib/industry";
import { createIndustry } from "./actions";
import { IndustryForm } from "./industry-form";

export function StartView({ industries }: { industries: Industry[] }) {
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
      <section aria-labelledby="industries-heading">
        <h2 id="industries-heading">Industries</h2>
        {industries.length === 0 ? (
          <p>No industries saved yet.</p>
        ) : (
          <ol>
            {industries.map((industry) => (
              <li key={industry.id}>{`${industry.name} (ID ${industry.id})`}</li>
            ))}
          </ol>
        )}
        <IndustryForm action={createIndustry} />
      </section>
    </main>
  );
}
