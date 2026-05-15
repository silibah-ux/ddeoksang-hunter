"use client";

import { MainLayout } from "@/components/layout/main-layout";
import { useLocale } from "@/lib/i18n/context";

export function PrivacyContent() {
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
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">개인정보처리방침</h1>
        <p className="mt-2 text-xs text-[rgba(255,255,255,0.4)]">
          시행일: 2026년 4월 17일 · 최종 개정: 2026년 4월 21일
        </p>
      </header>

      <Section title="1. 개요">
        떡상헌터(이하 &quot;서비스&quot;)는 이용자의 개인정보를 중요하게 생각하며, 「개인정보
        보호법」 및 관련 법령을 준수하고 있습니다. 본 방침은 서비스가 수집하는 정보,
        이용 목적, 보관 기간, 이용자 권리 등을 설명합니다.
      </Section>

      <Section title="2. 수집하는 정보">
        <p className="mb-2">서비스는 회원가입 없이 이용 가능하며, 다음 정보만 수집합니다.</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">자동 수집 정보</strong>: 접속 IP 주소, 브라우저 종류,
            OS, 접속 시각, 검색 키워드, 페이지 방문 기록 (Vercel 플랫폼 로그)
          </li>
          <li>
            <strong className="text-white">이용자 브라우저 저장</strong>: 즐겨찾기한 영상 목록
            (localStorage, 서버 전송 없음)
          </li>
        </ul>
        <p className="mt-3 text-sm">
          ※ 서비스는 이름, 이메일, 전화번호 등 직접적인 개인식별 정보를 수집하지 않습니다.
        </p>
      </Section>

      <Section title="3. 이용 목적">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>서비스 제공 및 YouTube 영상 검색 기능 운영</li>
          <li>서비스 품질 개선 및 이용 통계 분석</li>
          <li>어뷰징·과도한 요청 방지 (rate limiting)</li>
          <li>법적 분쟁 발생 시 증거자료 확보</li>
        </ul>
      </Section>

      <Section title="4. 보관 기간">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">서비스 로그 (IP/접속 기록)</strong>: 최대 30일
          </li>
          <li>
            <strong className="text-white">수집된 YouTube 공개 영상 메타데이터</strong>: 마지막
            수집 시점 기준 90일 (이후 자동 삭제)
          </li>
          <li>
            <strong className="text-white">즐겨찾기 데이터</strong>: 이용자 브라우저에만 저장,
            서비스 서버 비저장. 이용자가 브라우저 캐시/데이터를 삭제하면 동시 삭제됩니다.
          </li>
          <li>검색 캐시: 1시간 (Upstash Redis)</li>
        </ul>
      </Section>

      <Section title="5. 제3자 제공 및 처리 위탁">
        <p className="mb-2 text-sm">
          서비스는 이용자의 개인정보를 제3자에게 제공하거나 판매하지 않습니다. 서비스 운영을
          위해 다음 업체의 인프라/API를 사용합니다.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">Google LLC (YouTube Data API)</strong> — 영상 검색·
            메타데이터 조회. 이용자 검색어가 Google 서버로 전송됩니다.
          </li>
          <li>
            <strong className="text-white">Vercel Inc.</strong> — 웹 호스팅, 접속 로그 처리
          </li>
          <li>
            <strong className="text-white">Supabase Inc.</strong> — 큐레이션 DB (YouTube 공개
            메타데이터만 저장, 이용자 식별 정보 없음)
          </li>
          <li>
            <strong className="text-white">Upstash Inc.</strong> — Redis 캐시
          </li>
        </ul>
      </Section>

      <Section title="6. 이용자의 권리">
        <p className="text-sm">이용자는 언제든지 다음 권리를 행사할 수 있습니다.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>수집된 정보의 열람·삭제 요구</li>
          <li>즐겨찾기 데이터 삭제 (브라우저 데이터 삭제로 즉시 가능)</li>
          <li>서비스 이용 중단</li>
        </ul>
        <p className="mt-3 text-sm">
          권리 행사 또는 개인정보 관련 문의는 아래 연락처로 해주세요.
        </p>
      </Section>

      <Section title="7. 쿠키 및 유사 기술">
        <p className="text-sm">
          서비스는 로그인 세션용 쿠키를 사용하지 않습니다. 이용자 브라우저의 localStorage에
          즐겨찾기 목록이 저장되며, 이는 이용자의 기기 내에만 존재합니다.
        </p>
      </Section>

      <Section title="8. 개인정보의 안전성 확보 조치">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>서비스 접근 시 HTTPS 전 구간 암호화 통신</li>
          <li>DB 접근 권한 최소화 및 접근 기록 관리</li>
          <li>API 키 등 민감 정보의 환경변수 분리 관리</li>
          <li>공급업체(Vercel, Supabase 등)의 SOC 2 / ISO 27001 인증 활용</li>
        </ul>
      </Section>

      <Section title="9. 아동의 개인정보">
        <p className="text-sm">
          서비스는 만 14세 미만 아동을 주 이용 대상으로 하지 않으며, 해당 연령의 개인정보를
          의도적으로 수집하지 않습니다.
        </p>
      </Section>

      <Section title="10. 개인정보보호책임자 및 문의">
        <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] p-4 text-sm">
          <p>
            <strong className="text-white">이메일</strong>:{" "}
            <a href="mailto:silibah@gmail.com" className="text-accent-red hover:underline">
              silibah@gmail.com
            </a>
          </p>
          <p className="mt-2">
            <strong className="text-white">권리 구제 기관</strong>
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-[rgba(255,255,255,0.5)]">
            <li>개인정보보호위원회 (privacy.go.kr) · 국번없이 182</li>
            <li>개인정보침해신고센터 (privacy.kisa.or.kr) · 국번없이 118</li>
            <li>대검찰청 사이버수사과 (spo.go.kr) · 국번없이 1301</li>
            <li>경찰청 사이버수사국 (ecrm.cyber.go.kr) · 국번없이 182</li>
          </ul>
        </div>
      </Section>

      <Section title="11. 정책 변경">
        <p className="text-sm">
          본 방침은 법령, 서비스 변경 등에 따라 수정될 수 있으며, 변경 시 시행일 최소 7일 전
          공지합니다. 중대한 변경 시 30일 전 공지합니다.
        </p>
      </Section>
    </article>
  );
}

function EnBody() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 py-8 text-[rgba(255,255,255,0.75)]">
      <header className="text-center">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-[rgba(255,255,255,0.4)]">
          Effective: April 17, 2026 · Last revised: April 21, 2026
        </p>
        <p className="mt-1 text-[10px] text-[rgba(255,255,255,0.3)]">
          This English version is provided for convenience. The Korean version is the legally
          binding text.
        </p>
      </header>

      <Section title="1. Overview">
        OutlierScope (&quot;the Service&quot;) values your privacy and complies with Korea&apos;s
        Personal Information Protection Act and related laws. This policy explains what
        information we collect, how we use it, how long we retain it, and your rights.
      </Section>

      <Section title="2. Information We Collect">
        <p className="mb-2">The Service can be used without registration and collects only:</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">Automatically collected</strong>: IP address, browser
            type, OS, access timestamps, search keywords, page visit history (via Vercel
            platform logs).
          </li>
          <li>
            <strong className="text-white">Stored in your browser</strong>: list of favorited
            videos (localStorage; never transmitted to our server).
          </li>
        </ul>
        <p className="mt-3 text-sm">
          ※ The Service does not collect direct personal identifiers such as name, email, or
          phone number.
        </p>
      </Section>

      <Section title="3. Purposes of Use">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Operating the Service and the YouTube video search feature.</li>
          <li>Improving Service quality and analyzing usage statistics.</li>
          <li>Preventing abuse and excessive requests (rate limiting).</li>
          <li>Preserving evidence in case of legal disputes.</li>
        </ul>
      </Section>

      <Section title="4. Retention Period">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">Service logs (IP / access records)</strong>: up to
            30 days.
          </li>
          <li>
            <strong className="text-white">Collected YouTube public video metadata</strong>: 90
            days from the last fetch (auto-deleted thereafter).
          </li>
          <li>
            <strong className="text-white">Favorites</strong>: stored only in your browser; not
            stored on our servers. Clearing your browser data also removes them.
          </li>
          <li>Search cache: 1 hour (Upstash Redis).</li>
        </ul>
      </Section>

      <Section title="5. Third-Party Disclosure and Processing">
        <p className="mb-2 text-sm">
          We do not sell or share your personal information with third parties. The Service
          relies on the following providers&apos; infrastructure / APIs to operate:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>
            <strong className="text-white">Google LLC (YouTube Data API)</strong> — video
            search and metadata retrieval. Your search query is transmitted to Google servers.
          </li>
          <li>
            <strong className="text-white">Vercel Inc.</strong> — web hosting and access log
            processing.
          </li>
          <li>
            <strong className="text-white">Supabase Inc.</strong> — curation database (only
            public YouTube metadata; no user identifiers).
          </li>
          <li>
            <strong className="text-white">Upstash Inc.</strong> — Redis cache.
          </li>
        </ul>
      </Section>

      <Section title="6. Your Rights">
        <p className="text-sm">You may exercise the following rights at any time:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>Request access to or deletion of collected information.</li>
          <li>
            Delete favorites data (immediately possible by clearing your browser data).
          </li>
          <li>Stop using the Service.</li>
        </ul>
        <p className="mt-3 text-sm">
          For requests or privacy-related questions, please contact us at the address below.
        </p>
      </Section>

      <Section title="7. Cookies and Similar Technologies">
        <p className="text-sm">
          The Service does not use session cookies for login. A list of favorites is stored in
          your browser&apos;s localStorage and never leaves your device.
        </p>
      </Section>

      <Section title="8. Security Measures">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>End-to-end HTTPS encryption for all access.</li>
          <li>Minimized DB access privileges and audited access records.</li>
          <li>Sensitive credentials (API keys) kept in environment variables.</li>
          <li>
            Reliance on suppliers (Vercel, Supabase, etc.) holding SOC 2 / ISO 27001
            certifications.
          </li>
        </ul>
      </Section>

      <Section title="9. Children's Privacy">
        <p className="text-sm">
          The Service is not directed at children under 14 and does not knowingly collect
          personal information from that age group.
        </p>
      </Section>

      <Section title="10. Privacy Officer and Contact">
        <div className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] p-4 text-sm">
          <p>
            <strong className="text-white">Email</strong>:{" "}
            <a href="mailto:silibah@gmail.com" className="text-accent-red hover:underline">
              silibah@gmail.com
            </a>
          </p>
          <p className="mt-2">
            <strong className="text-white">Korean redress authorities</strong>
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-[rgba(255,255,255,0.5)]">
            <li>Personal Information Protection Commission (privacy.go.kr) · 182</li>
            <li>KISA Privacy Infringement Report Center (privacy.kisa.or.kr) · 118</li>
            <li>Supreme Prosecutors&apos; Office Cybercrime Division (spo.go.kr) · 1301</li>
            <li>National Police Agency Cyber Bureau (ecrm.cyber.go.kr) · 182</li>
          </ul>
        </div>
      </Section>

      <Section title="11. Policy Changes">
        <p className="text-sm">
          This policy may change in line with applicable laws or Service updates. Changes will
          be announced at least 7 days before they take effect (30 days for material changes).
        </p>
      </Section>
    </article>
  );
}
