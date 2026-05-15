"use client";

import { MainLayout } from "@/components/layout/main-layout";
import { useLocale } from "@/lib/i18n/context";

export function TermsContent() {
  const { locale } = useLocale();
  return <MainLayout>{locale === "en" ? <EnBody /> : <KoBody />}</MainLayout>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-white">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

function KoBody() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 py-8 text-[rgba(255,255,255,0.75)]">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">서비스 이용약관</h1>
        <p className="mt-2 text-xs text-[rgba(255,255,255,0.4)]">
          시행일: 2026년 4월 17일 · 최종 개정: 2026년 4월 21일
        </p>
      </header>

      <Section title="제1조 (목적)">
        본 약관은 떡상헌터(이하 &quot;서비스&quot;)가 제공하는 유튜브 떡상 영상 탐색
        서비스의 이용과 관련하여 서비스와 이용자의 권리·의무 및 책임사항을 규정함을 목적으로
        합니다.
      </Section>

      <Section title="제2조 (용어의 정의)">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">서비스</strong>: 떡상헌터 웹사이트(
            <a href="https://ddeoksang-hunter.vercel.app" className="text-accent-red hover:underline">
              ddeoksang-hunter.vercel.app
            </a>
            )에서 제공하는 모든 기능
          </li>
          <li>
            <strong className="text-white">이용자</strong>: 서비스에 접속하여 이용하는 모든 자
          </li>
          <li>
            <strong className="text-white">YouTube 데이터</strong>: YouTube Data API v3를 통해
            제공되는 공개 영상 메타데이터 (조회수, 좋아요, 채널 정보 등)
          </li>
          <li>
            <strong className="text-white">떡상 점수</strong>: 서비스의 자체 알고리즘으로
            산출한 채널 규모 대비 영상 성과 지표
          </li>
        </ul>
      </Section>

      <Section title="제3조 (약관의 효력 및 변경)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>본 약관은 서비스 사이트에 게시함으로써 효력이 발생합니다.</li>
          <li>
            서비스는 법령 또는 운영상 필요에 따라 약관을 변경할 수 있으며, 변경 시 시행일
            최소 7일 전 (이용자에게 불리한 변경은 30일 전) 사이트에 공지합니다.
          </li>
          <li>
            이용자가 변경된 약관에 동의하지 않는 경우 서비스 이용을 중단할 수 있으며,
            공지 후 계속 이용 시 변경에 동의한 것으로 간주합니다.
          </li>
        </ol>
      </Section>

      <Section title="제4조 (서비스의 제공)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>서비스는 다음 기능을 제공합니다.
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              <li>YouTube 영상 검색 및 떡상 점수 표시</li>
              <li>큐레이션 영상 피드 (&quot;오늘의 떡상&quot;)</li>
              <li>영상 즐겨찾기 (브라우저 저장)</li>
              <li>다국가/다언어 필터</li>
            </ul>
          </li>
          <li>
            서비스는 24시간 연중무휴 제공을 원칙으로 하되, 시스템 점검, 장애, 외부 API
            (YouTube, Supabase 등) 장애 시 일시 중단될 수 있습니다.
          </li>
          <li>서비스는 사전 고지 없이 기능을 추가·변경·삭제할 수 있습니다.</li>
        </ol>
      </Section>

      <Section title="제5조 (이용자의 의무)">
        <p className="mb-2 text-sm">이용자는 다음 행위를 해서는 안 됩니다.</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>서비스 또는 서버에 과도한 부하를 주는 자동화된 접근 (스크래핑, 봇 등)</li>
          <li>서비스의 API 엔드포인트를 무단으로 대량 호출</li>
          <li>서비스 취약점을 악용하거나 보안을 우회하려는 시도</li>
          <li>YouTube 콘텐츠의 저작권을 침해하는 방식으로 서비스 결과물 이용</li>
          <li>서비스를 영리 목적의 재판매, 재배포에 이용</li>
          <li>기타 관련 법령에 위반되는 행위</li>
        </ol>
      </Section>

      <Section title="제6조 (YouTube 데이터에 관한 사항)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            서비스에 표시되는 모든 YouTube 영상·채널·통계 정보는 YouTube Data API v3를 통해
            제공되는 공개 데이터이며, 모든 저작권은 해당 YouTube 크리에이터 또는 YouTube에
            있습니다.
          </li>
          <li>
            서비스는 영상 콘텐츠 자체를 저장·재배포하지 않으며, YouTube 공식 링크를 통해
            실제 영상 시청이 이루어지도록 안내합니다.
          </li>
          <li>
            서비스의 이용은 YouTube{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              서비스 약관
            </a>
            ,{" "}
            <a
              href="https://developers.google.com/youtube/terms/api-services-terms-of-service"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              YouTube API Services Terms
            </a>
            , 그리고{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              Google 개인정보처리방침
            </a>
            의 적용을 받습니다. 이용자가 이 서비스를 통해 조회·이용하는 모든 YouTube 콘텐츠
            및 개인정보는 위 Google/YouTube 정책의 대상이 됩니다.
          </li>
          <li>
            떡상 점수, 참여율 등 서비스가 산출한 파생 지표는 참고용이며, 정확성·
            완전성을 보증하지 않습니다.
          </li>
        </ol>
      </Section>

      <Section title="제7조 (지적재산권)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            서비스의 로고, UI, 알고리즘, 소스 코드 등 서비스 자체의 저작권은 서비스
            운영자에게 있습니다.
          </li>
          <li>
            이용자는 개인적, 비상업적 용도에 한해 서비스가 제공하는 분석 결과를 자유롭게 참고할
            수 있습니다.
          </li>
          <li>
            서비스 결과물을 상업적 보고서, 출판물, 다른 서비스에 재사용하려는 경우 사전에
            서면 동의를 받아야 합니다.
          </li>
        </ol>
      </Section>

      <Section title="제8조 (서비스의 면책)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            서비스는 천재지변, 전시, 사변, 정전, 외부 API 장애 등 불가항력 사유로 인한
            서비스 중단에 대해 책임지지 않습니다.
          </li>
          <li>
            서비스는 이용자가 서비스를 통해 얻은 정보·자료로부터 발생한 손해에 대해 직접적
            책임을 지지 않습니다. 떡상 점수 등은 참고 지표일 뿐, 콘텐츠 제작의 성공을
            보장하지 않습니다.
          </li>
          <li>
            이용자 간 또는 이용자와 제3자 간 분쟁에 서비스는 관여하지 않으며, 이로 인한
            손해를 배상할 책임이 없습니다.
          </li>
          <li>
            무료로 제공되는 서비스의 이용과 관련하여 관련 법령에 특별한 규정이 없는 한
            서비스는 책임을 지지 않습니다.
          </li>
        </ol>
      </Section>

      <Section title="제9조 (서비스 이용 제한)">
        <p className="text-sm">
          이용자가 제5조를 위반하거나 서비스 운영을 방해하는 경우, 서비스는 사전 통지 없이
          해당 이용자의 접근을 차단(IP 차단 등)할 수 있습니다.
        </p>
      </Section>

      <Section title="제10조 (준거법 및 관할)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>본 약관의 해석 및 서비스 이용과 관련된 분쟁은 대한민국 법을 준거법으로 합니다.</li>
          <li>
            서비스 이용에 관하여 분쟁이 발생한 경우 서비스 운영자의 주소지를 관할하는 법원을
            1심 관할 법원으로 합니다.
          </li>
        </ol>
      </Section>

      <Section title="제11조 (문의처)">
        <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] p-4 text-sm">
          <p>
            <strong className="text-white">이메일</strong>:{" "}
            <a href="mailto:silibah@gmail.com" className="text-accent-red hover:underline">
              silibah@gmail.com
            </a>
          </p>
          <p className="mt-1 text-xs text-[rgba(255,255,255,0.5)]">
            서비스 이용 관련 문의, 버그 리포트, 제휴 제안을 환영합니다.
          </p>
        </div>
      </Section>

      <p className="pt-8 text-center text-xs text-[rgba(255,255,255,0.3)]">
        본 약관은 2026년 4월 17일부터 시행됩니다.
      </p>
    </article>
  );
}

function EnBody() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 py-8 text-[rgba(255,255,255,0.75)]">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Terms of Service</h1>
        <p className="mt-2 text-xs text-[rgba(255,255,255,0.4)]">
          Effective: April 17, 2026 · Last revised: April 21, 2026
        </p>
        <p className="mt-1 text-[10px] text-[rgba(255,255,255,0.3)]">
          This English version is provided for convenience. The Korean version is the legally
          binding text.
        </p>
      </header>

      <Section title="Article 1 (Purpose)">
        These Terms govern your use of the YouTube outlier-video discovery service provided by
        OutlierScope (&quot;the Service&quot;) and define the rights, obligations, and
        responsibilities of the Service and its users.
      </Section>

      <Section title="Article 2 (Definitions)">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">Service</strong>: all features provided at the
            OutlierScope website (
            <a href="https://ddeoksang-hunter.vercel.app" className="text-accent-red hover:underline">
              ddeoksang-hunter.vercel.app
            </a>
            ).
          </li>
          <li>
            <strong className="text-white">User</strong>: anyone who accesses and uses the
            Service.
          </li>
          <li>
            <strong className="text-white">YouTube Data</strong>: public video metadata
            provided via the YouTube Data API v3 (view counts, likes, channel info, etc.).
          </li>
          <li>
            <strong className="text-white">Outlier Score</strong>: a performance indicator,
            relative to the channel&apos;s scale, computed by the Service&apos;s proprietary
            algorithm.
          </li>
        </ul>
      </Section>

      <Section title="Article 3 (Effect and Changes)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>These Terms take effect upon publication on the Service&apos;s website.</li>
          <li>
            The Service may modify these Terms in response to legal or operational needs.
            Changes will be announced on the site at least 7 days before they take effect (30
            days for changes unfavorable to users).
          </li>
          <li>
            If you do not agree to the modified Terms, you may stop using the Service.
            Continued use after notice is deemed acceptance of the changes.
          </li>
        </ol>
      </Section>

      <Section title="Article 4 (Service Provision)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>The Service provides the following features:
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              <li>YouTube video search with outlier score display.</li>
              <li>Curated video feed (&quot;Today&apos;s Outliers&quot;).</li>
              <li>Video favorites (stored in your browser).</li>
              <li>Multi-region / multi-language filters.</li>
            </ul>
          </li>
          <li>
            The Service is provided 24/7 in principle, but may be temporarily unavailable due
            to maintenance, failures, or outages of external APIs (YouTube, Supabase, etc.).
          </li>
          <li>
            The Service may add, change, or remove features without prior notice.
          </li>
        </ol>
      </Section>

      <Section title="Article 5 (User Obligations)">
        <p className="mb-2 text-sm">Users must not do any of the following:</p>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            Automated access (scraping, bots, etc.) that puts excessive load on the Service or
            its servers.
          </li>
          <li>Unauthorized mass calls to the Service&apos;s API endpoints.</li>
          <li>
            Exploit vulnerabilities or attempt to bypass the Service&apos;s security measures.
          </li>
          <li>
            Use the Service&apos;s output in ways that infringe YouTube content copyrights.
          </li>
          <li>Resell or redistribute the Service for commercial purposes.</li>
          <li>Any other act that violates applicable laws.</li>
        </ol>
      </Section>

      <Section title="Article 6 (Regarding YouTube Data)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            All YouTube video, channel, and statistics information displayed by the Service is
            public data obtained via the YouTube Data API v3. All copyrights belong to the
            respective YouTube creator or YouTube itself.
          </li>
          <li>
            The Service does not store or redistribute video content itself; viewing happens
            through the official YouTube link.
          </li>
          <li>
            Use of the Service is governed by the YouTube{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              Terms of Service
            </a>
            , the{" "}
            <a
              href="https://developers.google.com/youtube/terms/api-services-terms-of-service"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              YouTube API Services Terms
            </a>
            , and the{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-red hover:underline"
            >
              Google Privacy Policy
            </a>
            . All YouTube content and personal information accessed through the Service is
            subject to those Google/YouTube policies.
          </li>
          <li>
            Derived metrics such as the outlier score and engagement rate are provided for
            reference only; accuracy and completeness are not guaranteed.
          </li>
        </ol>
      </Section>

      <Section title="Article 7 (Intellectual Property)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            Copyright in the Service itself — logo, UI, algorithms, source code — belongs to
            the Service operator.
          </li>
          <li>
            Users may freely reference the Service&apos;s analytical results for personal,
            non-commercial use.
          </li>
          <li>
            Reuse of the Service&apos;s output in commercial reports, publications, or other
            services requires prior written consent.
          </li>
        </ol>
      </Section>

      <Section title="Article 8 (Disclaimer)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            The Service is not liable for downtime caused by force majeure events such as
            natural disasters, war, riots, power outages, or failures of external APIs.
          </li>
          <li>
            The Service is not directly liable for damages arising from information or
            materials obtained through the Service. Outlier scores and similar metrics are
            reference indicators only and do not guarantee content creation success.
          </li>
          <li>
            The Service does not intervene in disputes between users, or between users and
            third parties, and bears no liability for any resulting damages.
          </li>
          <li>
            Where the Service is provided free of charge, the Service bears no liability
            unless required by applicable law.
          </li>
        </ol>
      </Section>

      <Section title="Article 9 (Service Restrictions)">
        <p className="text-sm">
          If a user violates Article 5 or interferes with Service operation, the Service may
          block that user&apos;s access (e.g., IP block) without prior notice.
        </p>
      </Section>

      <Section title="Article 10 (Governing Law and Jurisdiction)">
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>
            These Terms are interpreted under, and disputes are governed by, the laws of the
            Republic of Korea.
          </li>
          <li>
            Disputes about the Service are subject to the court of first instance having
            jurisdiction over the Service operator&apos;s address.
          </li>
        </ol>
      </Section>

      <Section title="Article 11 (Contact)">
        <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] p-4 text-sm">
          <p>
            <strong className="text-white">Email</strong>:{" "}
            <a href="mailto:silibah@gmail.com" className="text-accent-red hover:underline">
              silibah@gmail.com
            </a>
          </p>
          <p className="mt-1 text-xs text-[rgba(255,255,255,0.5)]">
            Inquiries about Service use, bug reports, and partnership proposals are welcome.
          </p>
        </div>
      </Section>

      <p className="pt-8 text-center text-xs text-[rgba(255,255,255,0.3)]">
        These Terms take effect on April 17, 2026.
      </p>
    </article>
  );
}
