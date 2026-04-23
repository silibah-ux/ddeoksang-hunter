import type { Metadata } from "next";
import { MainLayout } from "@/components/layout/main-layout";

export const metadata: Metadata = {
  title: "서비스 이용약관",
  description: "떡상헌터 이용 조건 및 이용자·운영자 권리의무",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <MainLayout>
      <article className="mx-auto max-w-3xl space-y-6 py-8 text-[rgba(255,255,255,0.75)]">
        <header className="text-center">
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
            서비스 이용약관
          </h1>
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
            <li>
              서비스는 사전 고지 없이 기능을 추가·변경·삭제할 수 있습니다.
            </li>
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
    </MainLayout>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-white">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}
