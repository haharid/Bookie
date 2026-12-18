/* Reference examples from the supplied CSS EPUB. Keep sample content inside the example preview. */
(function () {
  "use strict";
  const groups = {
  "유튜브": [
    {
      "label": "전체형",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n\n  <div class=\"wi\">\n    <div class=\"wn\">하루 5분, 집중력 높이는 방법</div>\n    <div class=\"wm\">조회수 1.2만회 · 2일 전</div>\n    <div class=\"wtag\">#집중력 #공부 #집중력연구소</div>\n  </div>\n\n  <div class=\"wch\">\n    <div class=\"wcp\">집</div>\n    <div class=\"wci\">\n      <div class=\"wcnm\">집중력 연구소</div>\n      <div class=\"wcs\">구독자 12.3만명</div>\n    </div>\n    <span class=\"wsubscribe\">구독</span>\n  </div>\n\n  <div class=\"wactions\">\n    <span class=\"wbtn\">👍 1.2천 · 👎</span>\n    <span class=\"wbtn\">↗ 공유</span>\n    <span class=\"wbtn\">저장</span>\n  </div>\n\n  <div class=\"wdesc\">\n    <p>오늘은 하루 5분으로 시작하는 집중력 연습을 소개합니다.</p>\n    <p>여러분이 직접 해 본 방법도 댓글로 알려 주세요.</p>\n  </div>\n\n  <div class=\"wc\">\n\n    <div class=\"wcount\">\n      댓글 (125)\n      <span class=\"wsort\">☰ 정렬 기준</span>\n    </div>\n\n    \n    <div class=\"cmt\">\n      <div class=\"wpin\">📌 @focus_lab님이 고정함</div>\n      <div class=\"wca\">\n        <span class=\"wcname wcreator\">@focus_lab</span>\n        <span class=\"wct\">2일 전</span>\n      </div>\n      <div class=\"wcc\">\n        오늘부터 함께 시작해 봐요. 하루 5분이면 충분합니다!\n      </div>\n      <div class=\"wcf\">\n        <span>👍 312</span>\n        <span>👎</span>\n        <span>답글</span>\n      </div>\n      <div class=\"wreply\">⌄ 답글 2개</div>\n    </div>\n\n    \n      <div class=\"wdesc\">\n      <div class=\"wca\">\n        <span class=\"wcname\">@morning</span>\n        <span class=\"wct\">1일 전</span>\n      </div>\n      <div class=\"wcc\">내일부터 출근 전에 해 보려고요.</div>\n      <div class=\"wcf\">\n        <span>👍 18</span>\n        <span>답글</span>\n      </div>\n    </div>\n\n    \n      <div class=\"wdesc\">\n      <div class=\"wcc\">저도 오늘부터 같이 해 보려고요.</div>\n    </div>\n\n    \n    <div class=\"cmt\">\n      <div class=\"wca\">\n        <span class=\"wcname\">@nickname</span>\n        <span class=\"wct\">1시간 전</span>\n      </div>\n      <div class=\"wcc\">\n        와… 진짜 효과 있네요. 오늘부터 해봐야겠습니다.\n      </div>\n      <div class=\"wcf\">\n        <span>👍 24</span>\n        <span>답글</span>\n      </div>\n    </div>\n\n  </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "영상 + 제목",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n  <div class=\"wn\">렛츠 영에이스 시즌3 0화</div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 수만",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wcount\">댓글 (125)</div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "제목 + 조회수 + 댓글 수",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n\n  <div class=\"wn\">여름의 끝에서 | Official MV</div>\n  <div class=\"wm\">조회수 328만회 · 1주 전</div>\n  <div class=\"wcount\">댓글 (8,421)</div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글만",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wc\">\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">와 진짜 좋다…….</div>\n    </div>\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">\n        – <span class=\"wtime\">0:31</span>\n        “나다” ㅇㅈㄹㅋㅋㅋㅋㅋㅋㅋㅋ\n      </div>\n    </div>\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">\n        – <span class=\"wtime\">0:33</span>\n        ㅋㅋㅋㅋㅋㅋㅋ 이제 자기소개도 안 하네\n      </div>\n    </div>\n\n  </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 본문 + 반응",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\"><div class=\"wc\"><div class=\"cmt\">\n      <div class=\"wcc\">\n        와… 진짜 효과 있네요. 오늘부터 해봐야겠습니다.\n      </div>\n      <div class=\"wcf\">\n        <span>👍 24</span>\n        <span>답글</span>\n      </div>\n    </div></div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "고정 댓글",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\"><div class=\"wc\"><div class=\"cmt\">\n      <div class=\"wpin\">📌 @focus_lab님이 고정함</div>\n      <div class=\"wca\">\n        <span class=\"wcname wcreator\">@focus_lab</span>\n        <span class=\"wct\">2일 전</span>\n      </div>\n      <div class=\"wcc\">\n        오늘부터 함께 시작해 봐요. 하루 5분이면 충분합니다!\n      </div>\n      <div class=\"wcf\">\n        <span>👍 312</span>\n        <span>👎</span>\n        <span>답글</span>\n      </div>\n      <div class=\"wreply\">⌄ 답글 2개</div>\n    </div></div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "대댓글만",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wc\">\n\n      <div class=\"wdesc\">\n      <div class=\"wca\">\n        <span class=\"wcname\">@reply_user</span>\n      </div>\n      <div class=\"wcc\">여기 답글만 따로 넣어도 돼요.</div>\n    </div>\n\n      <div class=\"wdesc\">\n      <div class=\"wcc\">이름과 날짜를 모두 빼도 됩니다.</div>\n    </div>\n\n  </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "자막만",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy wy-caption\">\n  <div class=\"ytcaption-screen\">\n    <p class=\"ytcaption-space\"> </p>\n    <p class=\"ytcaption-line\">\n\n    </p>\n    <p class=\"ytcaption-line\">\n\n    </p>\n  </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "자막 + 댓글",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n\n  <div class=\"ytcaption-screen\">\n    <p class=\"ytcaption-line\">Q. 평화는 어떤 사람인가요?</p>\n    <p class=\"ytcaption-line\">“나다.”</p>\n  </div>\n\n  <div class=\"wc\">\n    <div class=\"wcount\">댓글 (125)</div>\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">\n        자기소개가 이렇게 끝난다고요?ㅋㅋㅋㅋㅋ\n      </div>\n    </div>\n  </div>\n\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 + 안내문",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n\n  <div class=\"wc\">\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">\n      오늘 영상도 잘 봤습니다.\n      </div></div>\n    <div class=\"cmt\">\n      <div class=\"wcc\">\n      오늘 영상도 잘 봤습니다.\n      </div></div>\n\n\n    <div class=\"cmt\">\n      <div class=\"wcc\">다음 편도 기대할게요.</div>\n    </div>\n\n      <div class=\"wdesc\">\n      <div class=\"wca\">\n        <span class=\"wcname\">@reply_user</span>\n      </div>\n      <div class=\"wcc\">여기 답글만 따로 넣어도 돼요.</div>\n    </div>\n\n      <div class=\"wdesc\">\n      <div class=\"wcc\">이름과 날짜를 모두 빼도 됩니다.</div></div>\n\n  </div>\n\n\n\n    <div class=\"wnote\">\n      이 영상은 댓글 일부가 삭제되었습니다.\n    </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "실시간 영상",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n    <div class=\"wsub\">오늘의 라이브가 시작됩니다.</div>\n  </div>\n\n  <div class=\"wn\">같이 공부해요 · 늦은 밤의 작업실</div>\n\n  <span class=\"wbadge wbadge-live\">● 실시간</span>\n  <span class=\"wm\">1,204명 시청 중</span>\n\n  <div class=\"wch\">\n    <div class=\"wcnm\">집중력 연구소</div>\n  </div>\n\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "사용할 수 없는 영상",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n    <div class=\"wstate\">\n      이 동영상은 더 이상 볼 수 없습니다.\n    </div>\n  </div>\n  <div class=\"wn\">삭제된 동영상</div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "작은 버전",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy wy-mini\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n\n\n  <div class=\"wn\">오늘의 기록 #12</div>\n\n  <div class=\"wch\">\n    <div class=\"wci\">\n      <div class=\"wcnm\">기록하는 사람</div>\n    </div>\n  </div>\n\n  <div class=\"wdesc\">\n    <p>아주 짧은 설명만 있는 버전.</p>\n  </div>\n\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "여러 줄 자막 + 긴 제목 + 문단형 댓글",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n\n\n  <div class=\"ytcaption-screen\">\n    <p class=\"ytcaption-line\">\n      이 자막은 화면 너비보다 길어지면 자연스럽게 다음 줄로\n      이어집니다. 검은 화면도 내용에 맞춰 함께 커집니다.\n    </p>\n    <p class=\"ytcaption-line\">\n      두 번째 자막을 추가해도 아래 모서리는 둥글게 남습니다.\n    </p>\n    <p class=\"ytcaption-line\">세 번째 자막.</p>\n  </div>\n\n  <div class=\"wn\">\n    제목이 길어져도 옆으로 잘리지 않고 자연스럽게\n    다음 줄로 이어지는 예시입니다\n  </div>\n\n  <div class=\"wch\">\n    <div class=\"wcp\">긴</div>\n    <div class=\"wci\">\n      <div class=\"wcnm\">\n        이름이 아주 길어도 줄을 바꾸어 표시하는 채널입니다\n      </div>\n      <div class=\"wcs\">구독자 1,234만명</div>\n    </div>\n    <span class=\"wsubscribe\">구독</span>\n  </div>\n\n  \n  <div class=\"cmt\">\n\n    <div class=\"wca\">\n      <span class=\"wcname\">@long_username</span>\n      <span class=\"wct\">3일 전 (수정됨)</span>\n    </div>\n\n    <div class=\"wcc\">\n      <p>댓글 안에 문단을 여러 개 넣을 수도 있어요.</p>\n      <p>\n        줄이 길어지면 자연스럽게 이어지고,\n        일반 본문의 들여쓰기가 들어오지 않도록 했습니다.\n      </p>\n    </div>\n\n    <div class=\"wcf\">\n      <span>👍 4.1천</span>\n      <span>답글</span>\n    </div>\n  </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "채널 메시지",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n\n  <div class=\"wmsg\">\n    <p class=\"wmsg-head\">\n      <span class=\"wplay\">▶</span> 메시지\n      <span class=\"wmsg-channel\">@채널아이디</span>\n    </p>\n\n    <p class=\"wmsg-bubble\">안녕하세요. 올리신 영상 때문에 연락드렸어요.</p>\n\n    <p class=\"wmsg-bubble wmsg-out\">네, 어떤 영상인가요?</p>\n  </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "채널 정보",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n<div class=\"wch\">\n    <div class=\"wcp\">집</div>\n    <div class=\"wci\">\n      <div class=\"wcnm\">집중력 연구소</div>\n      <div class=\"wcs\">구독자 12.3만명</div>\n    </div>\n    <span class=\"wsubscribe\">구독</span>\n  </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "영상 설명",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n<div class=\"wdesc\">\n    <p>오늘은 하루 5분으로 시작하는 집중력 연습을 소개합니다.</p>\n    <p>여러분이 직접 해 본 방법도 댓글로 알려 주세요.</p>\n  </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "영상 반응 버튼",
      "file": "★유튜브.html",
      "markup": "<div class=\"wy\">\n  <div class=\"wt\">\n    <span class=\"wplay\">▶</span>\n  </div>\n<div class=\"wactions\">\n    <span class=\"wbtn\">👍 1.2천 · 👎</span>\n    <span class=\"wbtn\">↗ 공유</span>\n    <span class=\"wbtn\">저장</span>\n  </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "카톡": [
    {
      "label": "대화 전체",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n<div class=\"ktop-notice-wrap\">\n    <div class=\"ktop-notice\">\n       공지\n    </div></div>\n  <div class=\"name\">이름</div>\n  <div class=\"kleft\">\n    <div class=\"kbubble\">요즘 잘 지내?</div>\n    <span class=\"time\">오후 2:10</span>\n  </div>\n\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:11</span>\n    <div class=\"kbubble\">응, 그럭저럭.f 넌?</div>\n  </div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">나는 요즘 일이 많아서 좀 바쁘다 ㅠㅠ</div>\n    <span class=\"time\">오후 2:12</span>\n  </div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">\n    \n    그나저나 지난주에 말한 그 프로젝트, 결국 진행하기로 했어.f</div>\n    <span class=\"time\">오후 2:12</span>\n  </div>\n\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:13</span>\n    <div class=\"kbubble\">\n    \n    오 진짜? 대박인데.f 잘 됐다!</div>\n  </div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">\n    \n    응, 근데 생각보다 일정이 빡세서 주말에도 일해야 할 듯.f.f.f</div>\n    <span class=\"time\">오후 2:14</span>\n  </div>\n\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:15</span>\n    <div class=\"kbubble\">그건 좀 그렇다 😅</div>\n  </div>\n\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:15</span>\n    <div class=\"kbubble\">혹시 내가 도와줄 수 있는 일 있어?</div>\n  </div>\n\n<div class=\"knoce\">\n    <span>상대방이 나갔습니다.</span>\n</div>\n  <div class=\"kleft\">\n    <div class=\"kbubble\">\n                    고마워 ㅎㅎ 그냥 이렇게 말 걸어주는 게 힘이 된다.f</div>\n    <span class=\"time\">오후 2:16</span>\n  </div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">사실 요즘 좀 지쳐 있었거든.f</div>\n  </div>\n\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:18</span>\n    <div class=\"kbubble\">그럴 땐 잠깐 쉬어야지.f 커피라도 한잔할래?</div>\n  </div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">좋지 ☕️ 이번 주말 어때?</div>\n    <span class=\"time\">오후 2:19</span>\n  </div>\n <div class=\"name\">이름</div>\n<div class=\"kleft\"><div class=\"kbubble\">\n    내용\n</div><span class=\"time\">오후 2:10</span></div>\n  <div class=\"kright\">\n    <span class=\"time\">오후 2:20</span>\n    <div class=\"kbubble\">일요일 오후 어때? 그때 시간 돼?</div>\n  </div>\n<div class=\"name\">이름</div>\n<div class=\"kleft\"><div class=\"kbubble\">\n    내용\n</div><span class=\"time\">오후 2:10</span></div>\n\n  <div class=\"kleft\">\n    <div class=\"kbubble\">응, 좋아.f 그때 보자 😊</div>\n    <span class=\"time\">오후 2:21</span>\n  </div>\n<div class=\"box_k2\"> <p class=\"ex51-inline1 name\">홍길동이 나갔습니다.</p></div>\n  <div class=\"ksystem\">f</div>\n  \n\n  <div class=\"kinput\">답장 쓰는 중<span class=\"kcursor\"></span></div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "상대 말풍선 · 이름과 시간",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n<div class=\"name\">이름</div>\n<div class=\"kleft\"><div class=\"kbubble\">\n  내용\n</div>\n <span class=\"time\">오후 2:10</span>\n  </div>\n  \n  </div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "내 말풍선 · 시간",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n  <div class=\"kright\">\n<span class=\"time\">오후 2:18</span>\n<div class=\"kbubble\">\n       내용\n</div></div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "이름과 말풍선",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n<div class=\"name\">이름</div>\n<div class=\"kleft\"><div class=\"kbubble\">\n    내용\n</div></div>\n  \n  </div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "답장 대화",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n<div class=\"kright\">\n  <span class=\"time\">오후 2:15</span>\n\n  <div class=\"kbubble krbubble\">\n    <div class=\"kreply\">\n      <div class=\"kreply-name\">이름에게 답장</div>\n      <div class=\"kreply-text\">주말에도 일해야 할 듯...</div>\n    </div>\n\n    <div class=\"kreply-answer\">그건 좀 그렇다 😅</div>\n  </div>\n</div>\n\n<div class=\"kleft\">\n  <div class=\"kbubble krbubble\">\n    <div class=\"kreply\">\n      <div class=\"kreply-name\">나에게 답장</div>\n      <div class=\"kreply-text\">혹시 내가 도와줄 수 있는 일 있어?</div>\n    </div>\n\n    <div class=\"kreply-answer\">고마워 ㅎㅎ 그냥 말 걸어주는 게 힘이 된다.</div>\n  </div>\n\n  <span class=\"time\">오후 2:16</span>\n</div>\n\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "내 인용 답장",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"kright\">\n  <span class=\"time\">오후 2:15</span>\n\n  <div class=\"kbubble krbubble\">\n    <div class=\"kreply\">\n      <div class=\"kreply-name\">이름에게 답장</div>\n      <div class=\"kreply-text\">주말에도 일해야 할 듯...</div>\n    </div>\n\n    <div class=\"kreply-answer\">그건 좀 그렇다 😅</div>\n  </div>\n</div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "상대 인용 답장",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"kleft\">\n  <div class=\"kbubble krbubble\">\n    <div class=\"kreply\">\n      <div class=\"kreply-name\">나에게 답장</div>\n      <div class=\"kreply-text\">혹시 내가 도와줄 수 있는 일 있어?</div>\n    </div>\n\n    <div class=\"kreply-answer\">고마워 ㅎㅎ 그냥 말 걸어주는 게 힘이 된다.</div>\n  </div>\n\n  <span class=\"time\">오후 2:16</span>\n</div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "입력 중",
      "file": "톡.html",
      "markup": "<div class=\"kchat\">\n<p class=\"name\">상대방 이름</p>\n\n<div class=\"kleft\">\n  <div class=\"kbubble ktyping\" role=\"img\" aria-label=\"입력 중\">\n    <span></span><span></span><span></span>\n  </div></div>\n\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "상단 공지",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"ktop-notice-wrap\">\n    <div class=\"ktop-notice\">\n       공지\n    </div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "퇴장 알림",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"knoce\">\n    <span>상대방이 나갔습니다.</span>\n</div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "시스템 문구",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"ksystem\">f</div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    },
    {
      "label": "입력창",
      "file": "톡.html",
      "markup": "<div class=\"kchat\"><div class=\"kinput\">답장 쓰는 중<span class=\"kcursor\"></span></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex51"
    }
  ],
  "문자": [
    {
      "label": "상대 문자",
      "file": "최종문자.html",
      "markup": "<p><br/></p>\n<div class=\"chat-box\">\n  <div class=\"name\">이름</div>\n  <div class=\"chat-you\"><div class=\"bubble\">내용</div></div>\n</div>\n<p><br/></p>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "내 문자",
      "file": "최종문자.html",
      "markup": "<p><br/></p>\n<div class=\"chat-box\">\n  <div class=\"chat-me\"><div class=\"bubble\">내용</div></div>\n</div>\n<p><br/></p>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "대화 전체",
      "file": "최종문자.html",
      "markup": "<div class=\"chat-box\">\n    <div class=\"name\">홍길동</div>\n  <div class=\"chat-you\">\n    <div class=\"bubble-wrap\">\n      <div class=\"bubble\">안녕하세요! 안녕하세요! 안녕하세요! 안녕하세요! 안녕하세요!</div>\n      <div class=\"time\">오전 9:12</div>\n    </div>\n  </div>\n\n  <div class=\"chat-me\">\n    <div class=\"bubble-wrap\"><div class=\"time\">오전 9:13</div>\n      <div class=\"bubble\">안녕하세2222222222222222222222222222요, 반가워요!</div>\n\n    </div>\n  </div>\n<div class=\"chat-you\">\n    <div class=\"bubble-wrap\">\n      <div class=\"bubble\">안녕</div>\n      <div class=\"time\">오전 9:15</div>\n    </div>\n  </div>\n  <div class=\"name\">이름</div>\n<div class=\"chat-you\">\n\n<div class=\"bubble\">내용</div>\n    </div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "상대 문자 · 이름과 시간",
      "file": "최종문자.html",
      "markup": "<div class=\"chat-you\">\n    <div class=\"name\">홍길동</div>\n    <div class=\"bubble-wrap\">\n      <div class=\"bubble\">오늘 날씨가 좋네요.</div>\n      <div class=\"time\">오전 9:15</div>\n    </div>\n  </div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "내 문자 · 시간",
      "file": "최종문자.html",
      "markup": "<div class=\"chat-me\">\n    <div class=\"bubble-wrap\">      <div class=\"time\">오전 9:18</div>\n      <div class=\"bubble\">오늘은333333333333333333333333333333333333333333333333333333333333333333333333333 333333333333 3333333333 뭐해?</div>\n\n    </div>\n  </div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "날짜 구분",
      "file": "최종문자.html",
      "markup": "<div class=\"chat-system\"><div class=\"bubble\">2025년 10월 27일</div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "문자 입력창",
      "file": "최종문자.html",
      "markup": "<div class=\"input-chat\">\n    <div class=\"input-box\">오늘은 뭐해 <span class=\"cursor\"></span></div>\n  </div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메시지 작성",
      "file": "메시지2.html",
      "markup": "<div class=\"rmsg rmsg-compose\">\n    <div class=\"rmsg-body\">\n      <p class=\"rmsg-text\">핸드폰 정말 좋아요. 너무 신나요. 감사합니다.</p>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "rmsg-example",
      "scope": "ex28"
    },
    {
      "label": "메시지함 · 상대 이름 포함",
      "file": "메시지2.html",
      "markup": "<div class=\"rmsg rmsg-inbox\">\n    <div class=\"rmsg-body\">\n      <p class=\"rmsg-recipient\">체사레 헤럴드</p>\n      <p class=\"rmsg-text\">일하고 계세요? 핸드폰 감사합니다.</p>\n    </div></div>",
      "styles": [
        "sns.css"
      ],
      "body": "rmsg-example",
      "scope": "ex28"
    },
    {
      "label": "메시지함 · 본문만",
      "file": "메시지2.html",
      "markup": "<div class=\"rmsg rmsg-inbox rmsg-inbox-text\">\n  <div class=\"rmsg-body\">\n    <p class=\"rmsg-text\">일하고 계세요? 핸드폰 감사합니다.</p>\n  </div>\n</div>",
      "styles": [
        "sns.css"
      ],
      "body": "rmsg-example",
      "scope": "ex28"
    }
  ],
  "인스타그램": [
    {
      "label": "전체형",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\">\n  <div class=\"sns-head\">\n    <span class=\"sns-avatar\">IG</span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        daily_moment\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n      <span class=\"sns-sub\">Seoul, Korea</span>\n    </span>\n\n    <span class=\"sns-follow\">팔로우</span>\n    <span class=\"sns-more\">•••</span>\n  </div>\n\n  <div class=\"sns-media sns-media-placeholder\">\n    게시물 사진\n  </div>\n\n  <div class=\"sns-actions\">\n    <span class=\"sns-action\">♡</span>\n    <span class=\"sns-action\">○</span>\n    <span class=\"sns-action\">✈</span>\n    <span class=\"sns-action sns-action-last\">▢</span>\n  </div>\n\n  <span class=\"sns-meta\">좋아요 12,438개</span>\n\n  <div class=\"sns-content\">\n    <p>\n      <strong>daily_moment</strong>\n      오늘의 서울. 유난히 천천히 흘러가던 오후였다.\n      <span class=\"sns-tag\">#서울 #일상기록</span>\n    </p>\n  </div>\n\n  <div class=\"sns-comments\">\n    <span class=\"sns-comment-count\">댓글 328개 모두 보기</span>\n\n    <p class=\"sns-comment\">\n      <strong>blue_summer</strong>\n      사진 분위기 너무 좋다\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n\n    <p class=\"sns-comment\">\n      <strong>night_reader</strong>\n      여기 어디예요?\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n  </div>\n\n  <span class=\"sns-time\">2시간 전</span>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "프로필 헤더",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-head\">\n    <span class=\"sns-avatar\">IG</span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        daily_moment\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n      <span class=\"sns-sub\">Seoul, Korea</span>\n    </span>\n\n    <span class=\"sns-follow\">팔로우</span>\n    <span class=\"sns-more\">•••</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "사진 영역",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-media sns-media-placeholder\">\n    게시물 사진\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "반응 버튼",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-actions\">\n    <span class=\"sns-action\">♡</span>\n    <span class=\"sns-action\">○</span>\n    <span class=\"sns-action\">✈</span>\n    <span class=\"sns-action sns-action-last\">▢</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "좋아요 수",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><span class=\"sns-meta\">좋아요 12,438개</span></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "게시문",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-content\">\n    <p>\n      <strong>daily_moment</strong>\n      오늘의 서울. 유난히 천천히 흘러가던 오후였다.\n      <span class=\"sns-tag\">#서울 #일상기록</span>\n    </p>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 묶음",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-comments\">\n    <span class=\"sns-comment-count\">댓글 328개 모두 보기</span>\n\n    <p class=\"sns-comment\">\n      <strong>blue_summer</strong>\n      사진 분위기 너무 좋다\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n\n    <p class=\"sns-comment\">\n      <strong>night_reader</strong>\n      여기 어디예요?\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 수",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-comments\"><span class=\"sns-comment-count\">댓글 328개 모두 보기</span></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 한 개",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-ig sns-full\"><div class=\"sns-comments\"><p class=\"sns-comment\">\n      <strong>blue_summer</strong>\n      사진 분위기 너무 좋다\n      <span class=\"sns-comment-heart\">♡</span>\n    </p></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "미니멀형",
      "file": "인스타x미니멀.xhtml",
      "markup": "<div class=\"snsbox sns-ig sns-mini\">\n  <div class=\"sns-head\">\n<span class=\"sns-avatar sns-ig-icon\"></span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        daily_moment\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n    </span>\n\n    <span class=\"sns-more\">•••</span>\n  </div>\n\n  <div class=\"sns-content\">\n    <p>\n      <strong>daily_moment</strong>\n      오늘은 평소보다 조금 천천히 걸었다.\n      <span class=\"sns-tag\">#오늘의기록</span>\n    </p>\n  </div>\n\n  <div class=\"sns-comments\">\n    <p class=\"sns-comment\">\n      <strong>blue_summer</strong>\n      문장이 너무 좋다\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n\n    <p class=\"sns-comment\">\n      <strong>night_reader</strong>\n      나도 오늘은 천천히 걸어봐야지\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n  </div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "X": [
    {
      "label": "전체형",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\">\n  <div class=\"sns-head\">\n    <span class=\"sns-avatar\">X</span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        오늘의 기록\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n      <span class=\"sns-sub\">@today_archive · 2시간</span>\n    </span>\n\n    <span class=\"sns-more\">•••</span>\n  </div>\n\n  <div class=\"sns-content\">\n    <p>\n      새벽 두 시의 도시는 조용한 게 아니라,\n      아주 작은 소리들로 가득 차 있다.<br/>\n      오늘도 잠들지 못한 사람들에게.\n      <span class=\"sns-tag\">#새벽기록</span>\n    </p>\n  </div>\n\n  <div class=\"sns-media sns-media-placeholder\">\n    게시물 이미지\n  </div>\n\n  <div class=\"sns-actions\">\n    <span class=\"sns-action\">↩ 184</span>\n    <span class=\"sns-action\">↻ 2,306</span>\n    <span class=\"sns-action\">♡ 1.8만</span>\n    <span class=\"sns-action sns-action-last\">▥ 24.8만</span>\n  </div>\n\n  \n\n  <div class=\"sns-thread\">\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        가끔은 답을 찾는 것보다 조용히 기다리는 편이\n        더 정확할 때가 있다.\n      </p>\n    </div>\n\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        아침이 오면 아무렇지 않은 얼굴로\n        다시 하루를 시작하겠지만.\n      </p>\n    </div>\n  </div>\n\n  \n\n  <div class=\"sns-comments\">\n    <span class=\"sns-comment-count\">답글 184개</span>\n\n    <p class=\"sns-comment\">\n      <strong>\n        새벽 산책\n        <span class=\"sns-thread-handle\">@night_walk</span>\n      </strong><br/>\n      조용할수록 평소에는 들리지 않던 소리가\n      더 선명해지는 것 같아요.\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n\n    <p class=\"sns-comment\">\n      <strong>\n        푸른 여름\n        <span class=\"sns-thread-handle\">@blue_summer</span>\n      </strong><br/>\n      마지막 문장이 오래 남네요.\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n  </div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "계정 헤더",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-head\">\n    <span class=\"sns-avatar\">X</span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        오늘의 기록\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n      <span class=\"sns-sub\">@today_archive · 2시간</span>\n    </span>\n\n    <span class=\"sns-more\">•••</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "게시문",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-content\">\n    <p>\n      새벽 두 시의 도시는 조용한 게 아니라,\n      아주 작은 소리들로 가득 차 있다.<br/>\n      오늘도 잠들지 못한 사람들에게.\n      <span class=\"sns-tag\">#새벽기록</span>\n    </p>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "반응 버튼",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-actions\">\n    <span class=\"sns-action\">↩ 184</span>\n    <span class=\"sns-action\">↻ 2,306</span>\n    <span class=\"sns-action\">♡ 1.8만</span>\n    <span class=\"sns-action sns-action-last\">▥ 24.8만</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "스레드",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-thread\">\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        가끔은 답을 찾는 것보다 조용히 기다리는 편이\n        더 정확할 때가 있다.\n      </p>\n    </div>\n\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        아침이 오면 아무렇지 않은 얼굴로\n        다시 하루를 시작하겠지만.\n      </p>\n    </div>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "스레드 글 한 개",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-thread\"><div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        가끔은 답을 찾는 것보다 조용히 기다리는 편이\n        더 정확할 때가 있다.\n      </p>\n    </div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "답글 한 개",
      "file": "인스타x맥시멈.html",
      "markup": "<div class=\"snsbox sns-x sns-full\"><div class=\"sns-comments\"><p class=\"sns-comment\">\n      <strong>\n        새벽 산책\n        <span class=\"sns-thread-handle\">@night_walk</span>\n      </strong><br/>\n      조용할수록 평소에는 들리지 않던 소리가\n      더 선명해지는 것 같아요.\n      <span class=\"sns-comment-heart\">♡</span>\n    </p></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "미니멀형",
      "file": "인스타x미니멀.xhtml",
      "markup": "<div class=\"snsbox sns-x sns-mini\">\n  <div class=\"sns-head\">\n    <span class=\"sns-avatar\">X</span>\n\n    <span class=\"sns-user\">\n      <strong class=\"sns-name\">\n        오늘의 기록\n        <span class=\"sns-verified\">✓</span>\n      </strong>\n      <span class=\"sns-sub\">@today_archive · 2시간</span>\n    </span>\n\n    <span class=\"sns-more\">•••</span>\n  </div>\n\n  <div class=\"sns-content\">\n    <p>\n      어떤 마음은 설명하는 순간보다\n      설명하지 못한 채 남아 있을 때 더 선명하다.\n    </p>\n  </div>\n\n  \n\n  <div class=\"sns-thread\">\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        말하지 않았다고 해서 존재하지 않았던 것은 아니다.\n      </p>\n    </div>\n\n    <div class=\"sns-thread-item\">\n      <span class=\"sns-thread-name\">\n        오늘의 기록\n        <span class=\"sns-thread-handle\">@today_archive</span>\n      </span>\n\n      <p>\n        오래 남는 마음은 대개 조용했다.\n      </p>\n    </div>\n  </div>\n    \n<div class=\"sns-thread\">\n    <div class=\"sns-thread-item\">\n          <p>말하지 않았다고 해서 존재하지 않았던 것은 아니다.</p>\n    </div>\n\n    <div class=\"sns-thread-item\">\n           <p>오래 남는 마음은 대개 조용했다.</p>\n    </div>\n  </div>\n\n  \n\n  <div class=\"sns-comments\">\n    <p class=\"sns-comment\">\n      <strong>\n        느린 오후\n        <span class=\"sns-thread-handle\">@slow_afternoon</span>\n      </strong><br/>\n      지금 제 마음과 꼭 닮은 문장이네요.\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n\n    <p class=\"sns-comment\">\n      <strong>\n        밤의 독자\n        <span class=\"sns-thread-handle\">@night_reader</span>\n      </strong><br/>\n      말하지 못한 마음도 분명 존재했겠죠.\n      <span class=\"sns-comment-heart\">♡</span>\n    </p>\n  </div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "인스타 DM": [
    {
      "label": "대화 전체",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\">\n  <div class=\"igdm-head\">\n<span class=\"igdm-avatar sns-ig-icon\"></span>\n\n    <span class=\"igdm-user\">\n      <strong class=\"igdm-name\">daily_moment</strong>\n      <span class=\"igdm-status\">활동 중</span>\n    </span>\n\n    <span class=\"igdm-info\">ⓘ</span>\n  </div>\n\n  <div class=\"igdm-chat\">\n    <span class=\"igdm-day\">오늘 오후 8:14</span>\n\n    <div class=\"igdm-left\">\n      <span class=\"igdm-sender\">daily_moment</span>\n      <p class=\"igdm-bubble\">오늘 서울 쪽에 있었어?</p>\n    </div>\n\n    <div class=\"igdm-right\">\n      <p class=\"igdm-bubble\">\n        응. 오후에 잠깐 다녀왔어.<br/>\n        생각보다 날씨가 정말 좋더라.\n      </p>\n    </div>\n\n    <div class=\"igdm-left\">\n      <p class=\"igdm-bubble\">\n        나도 갈 걸 그랬다.<br/>\n        사진보다 직접 보면 더 예뻤을 것 같아.\n      </p>\n\n      <span class=\"igdm-reaction\">♡ 1</span>\n    </div>\n\n    <div class=\"igdm-right\">\n      <p class=\"igdm-bubble\">\n        다음에는 같이 가자.<br/>\n        조용한 카페도 하나 발견했어.\n      </p>\n\n      <span class=\"igdm-seen\">읽음</span>\n    </div>\n  </div>\n\n  <div class=\"igdm-compose\">\n    <span class=\"igdm-camera\">◎</span>\n    <span class=\"igdm-placeholder\">메시지 보내기…</span>\n    <span class=\"igdm-heart\">♡</span>\n  </div>\n  \n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "상대 프로필",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-head\">\n<span class=\"igdm-avatar sns-ig-icon\"></span>\n\n    <span class=\"igdm-user\">\n      <strong class=\"igdm-name\">daily_moment</strong>\n      <span class=\"igdm-status\">활동 중</span>\n    </span>\n\n    <span class=\"igdm-info\">ⓘ</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "날짜 구분",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-chat\"><span class=\"igdm-day\">오늘 오후 8:14</span></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "상대 메시지",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-chat\"><div class=\"igdm-left\">\n      <span class=\"igdm-sender\">daily_moment</span>\n      <p class=\"igdm-bubble\">오늘 서울 쪽에 있었어?</p>\n    </div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "내 메시지",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-chat\"><div class=\"igdm-right\">\n      <p class=\"igdm-bubble\">\n        응. 오후에 잠깐 다녀왔어.<br/>\n        생각보다 날씨가 정말 좋더라.\n      </p>\n    </div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메시지 반응",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-chat\"><div class=\"igdm-left\"><span class=\"igdm-reaction\">♡ 1</span></div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "읽음 표시",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-chat\"><div class=\"igdm-right\"><span class=\"igdm-seen\">읽음</span></div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메시지 입력창",
      "file": "dm.html",
      "markup": "<div class=\"igdm-box\"><div class=\"igdm-compose\">\n    <span class=\"igdm-camera\">◎</span>\n    <span class=\"igdm-placeholder\">메시지 보내기…</span>\n    <span class=\"igdm-heart\">♡</span>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "디스코드": [
    {
      "label": "대화 전체",
      "file": "디코.html",
      "markup": "<div class=\"dd\">\n  <div class=\"dm\">\n    <img alt=\"U\" class=\"di\"/>\n    <div class=\"dt\">\n      <div class=\"dn\">\n        <span class=\"dn-name\">MysticFox</span>\n        <span class=\"dn-time\">오늘 21:42</span>\n      </div>\n      <div class=\"dc\">오늘은 EPUB 스타일링 실험 중이야 😄</div>\n    </div>\n  </div>\n\n  <div class=\"dm\">\n    <img alt=\"Me\" class=\"di\"/>\n    <div class=\"dt\">\n      <div class=\"dn\">\n        <span class=\"ex26-inline1 dn-name\">나</span>\n        <span class=\"dn-time\">21:43</span>\n      </div>\n      <div class=\"dc\">오, 이젠 진짜 디스코드 같아!</div>\n    </div>\n  </div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex26"
    },
    {
      "label": "메시지 한 개",
      "file": "디코.html",
      "markup": "<div class=\"dd\"><div class=\"dm\">\n    <img alt=\"U\" class=\"di\"/>\n    <div class=\"dt\">\n      <div class=\"dn\">\n        <span class=\"dn-name\">MysticFox</span>\n        <span class=\"dn-time\">오늘 21:42</span>\n      </div>\n      <div class=\"dc\">오늘은 EPUB 스타일링 실험 중이야 😄</div>\n    </div>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex26"
    },
    {
      "label": "닉네임과 시각",
      "file": "디코.html",
      "markup": "<div class=\"dd\"><div class=\"dm\"><div class=\"dt\"><div class=\"dn\">\n        <span class=\"dn-name\">MysticFox</span>\n        <span class=\"dn-time\">오늘 21:42</span>\n      </div></div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex26"
    },
    {
      "label": "메시지 본문",
      "file": "디코.html",
      "markup": "<div class=\"dd\"><div class=\"dm\"><div class=\"dt\"><div class=\"dc\">오늘은 EPUB 스타일링 실험 중이야 😄</div></div></div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex26"
    }
  ],
  "버블": [
    {
      "label": "대화 전체",
      "file": "버블.html",
      "markup": "<div class=\"box_bu\">\n    <p class=\"bu_arti\">고원</p>\n\n<table class=\"table_m\">\n      <tbody><tr><td class=\"td_b\"></td>\n<td class=\"td_w\"><p class=\"bg_Ib\"><span style=\"color: rgb(255, 255, 255)\">원이야 잘 잤어?♥</span>   </p>  </td></tr></tbody></table>\n    \n\n    <div class=\"box_bu2\">\n      <p class=\"bu_name\">고원</p>\n\n      <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">안녕하세요. 고원입니다 ^^*~</p>\n            </td></tr></tbody></table>\n\n     <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">보글 보내주셔서 감사합니다.~</p>\n            </td></tr></tbody></table>\n    <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">저는 밤12시에 잠들어 아침 7시 반에 일어났습니다.</p>\n            </td></tr></tbody></table>\n</div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "팬 메시지",
      "file": "버블.html",
      "markup": "<div class=\"box_bu\"><table class=\"table_m\">\n      <tbody><tr><td class=\"td_b\"></td>\n<td class=\"td_w\"><p class=\"bg_Ib\"><span style=\"color: rgb(255, 255, 255)\">원이야 잘 잤어?♥</span>   </p>  </td></tr></tbody></table></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "아티스트 메시지",
      "file": "버블.html",
      "markup": "<div class=\"box_bu\"><div class=\"box_bu2\"><table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">안녕하세요. 고원입니다 ^^*~</p>\n            </td></tr></tbody></table></div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "아티스트 메시지 묶음",
      "file": "버블.html",
      "markup": "<div class=\"box_bu\"><div class=\"box_bu2\">\n      <p class=\"bu_name\">고원</p>\n\n      <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">안녕하세요. 고원입니다 ^^*~</p>\n            </td></tr></tbody></table>\n\n     <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">보글 보내주셔서 감사합니다.~</p>\n            </td></tr></tbody></table>\n    <table class=\"table_u\">\n        <tbody><tr><td class=\"td_w\">\n              <p class=\"bg_Ub\">저는 밤12시에 잠들어 아침 7시 반에 일어났습니다.</p>\n            </td></tr></tbody></table>\n</div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "알림 미리보기": [
    {
      "label": "아이콘과 본문",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n    <p class=\"notice-title notice-title-general\"></p>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">📅</span>\n      <span class=\"notice-text\">오후 3시에 독서 모임이 있어요.</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "두 줄 알림",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n\n    <p class=\"notice-title notice-title-general\"></p>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">📅</span>\n      <span class=\"notice-text\">오후 3시에 독서 모임이 있어요.</span>\n    </div>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">💰</span>\n      <span class=\"notice-text\">계좌에 10,000원이 입금됐어요.</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "알림 두 개",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n\n    <p class=\"notice-title notice-title-general\"></p>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">📅</span>\n      <span class=\"notice-text\">오후 3시에 독서 모임이 있어요.</span>\n    </div>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">💰</span>\n      <span class=\"notice-text\">계좌에 10,000원이 입금됐어요.</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "게시판": [
    {
      "label": "게시글 전체 · 작성자 포함",
      "file": "게시판.html",
      "markup": "<div class=\"bb\">\n    <p class=\"bb-n\">헌터 커뮤니티</p>\n    <p class=\"bb-t\">이 검 아는 사람 있어?</p>\n    <p class=\"bb-a\">무명헌터</p>\n\n    <div class=\"bb-c\">\n      <p>오늘 던전 입구에서 주웠는데 손잡이에 이상한 문양이 있어.</p>\n      <p>감정 가능한 사람 있으면 알려줘.</p>\n    </div>\n\n    <div class=\"bb-list\">\n      <p class=\"bb-count\">댓글(12)</p>\n\n      <p class=\"bb-m\">\n        <strong>감정사K</strong>\n        각인 장비처럼 보이는데 사진만으로는 확실하지 않네요.\n      </p>\n\n      <p class=\"bb-r\">\n        ↳ <strong>무명헌터</strong>\n        내일 감정소에 가져가 볼게. 고마워.\n      </p>\n\n      <p class=\"bb-r\">\n        ↳↳ <strong>감정사K</strong>\n        가능하면 마력에 닿지 않게 포장해서 가져가세요.\n      </p>\n\n      <p class=\"bb-m\">\n        <strong>흰여우</strong>\n        북부 길드에서 쓰던 문양이랑 비슷해 보여요.\n      </p>\n    </div>\n  </div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "게시글 전체 · 작성자 없음",
      "file": "게시판.html",
      "markup": "<div class=\"bb\">\n\n    <p class=\"bb-t\">오늘 비 진짜 많이 온다</p>\n\n\n    <div class=\"bb-c\">\n      <p>잠깐 나갔다 왔는데 우산을 써도 다 젖었어.</p>\n      <p>다들 조심해서 들어가.</p>\n    </div>\n\n    <div class=\"bb-list\">\n      <p class=\"bb-count\">댓글(3)</p>\n\n      <p class=\"bb-m\">\n        <strong>구름한조각</strong>\n        여기도 아침부터 계속 쏟아지고 있어.\n      </p>\n\n      <p class=\"bb-r\">\n        ↳ <strong>느린산책</strong>\n        밤에는 더 많이 온대. 감기 조심해.\n      </p>\n\n      <p class=\"bb-m\">\n        <strong>여름밤</strong>\n        이런 날에는 따뜻한 커피가 최고지.\n      </p>\n    </div>\n  </div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "게시판명",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><p class=\"bb-n\">헌터 커뮤니티</p></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "글 제목",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><p class=\"bb-t\">이 검 아는 사람 있어?</p></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "작성자",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><p class=\"bb-a\">무명헌터</p></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "글 본문",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><div class=\"bb-c\">\n      <p>오늘 던전 입구에서 주웠는데 손잡이에 이상한 문양이 있어.</p>\n      <p>감정 가능한 사람 있으면 알려줘.</p>\n    </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 묶음",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><div class=\"bb-list\">\n      <p class=\"bb-count\">댓글(12)</p>\n\n      <p class=\"bb-m\">\n        <strong>감정사K</strong>\n        각인 장비처럼 보이는데 사진만으로는 확실하지 않네요.\n      </p>\n\n      <p class=\"bb-r\">\n        ↳ <strong>무명헌터</strong>\n        내일 감정소에 가져가 볼게. 고마워.\n      </p>\n\n      <p class=\"bb-r\">\n        ↳↳ <strong>감정사K</strong>\n        가능하면 마력에 닿지 않게 포장해서 가져가세요.\n      </p>\n\n      <p class=\"bb-m\">\n        <strong>흰여우</strong>\n        북부 길드에서 쓰던 문양이랑 비슷해 보여요.\n      </p>\n    </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 수",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><div class=\"bb-list\"><p class=\"bb-count\">댓글(12)</p></div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "댓글 한 개",
      "file": "게시판.html",
      "markup": "<div class=\"bb\"><div class=\"bb-list\"><p class=\"bb-m\">\n        <strong>감정사K</strong>\n        각인 장비처럼 보이는데 사진만으로는 확실하지 않네요.\n      </p></div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "게시글 목록",
      "file": "2.html",
      "markup": "<div class=\"zx-b\">\n\n    <div class=\"zx-r zx-h\">\n        <div class=\"zx-t\">제목</div>\n        <div class=\"zx-v\">조회수</div>\n    </div>\n\n    <div class=\"zx-r\">\n        <div class=\"zx-t\">방금..뭐였음?ㅅㅂㅋㅋㅋㅋ(2)</div>\n        <div class=\"zx-v\">89</div>\n    </div>\n\n    <div class=\"zx-r\">\n        <div class=\"zx-t\">얘들아 개그프로를 왜 보냐 여기 3분짜리 스탠드업 코미디가 있는데(4)</div>\n        <div class=\"zx-v\">113</div>\n    </div>\n\n    <div class=\"zx-r\">\n        <div class=\"zx-t\">대통령님 망돌 빼고 그시간에 솔라보이즈가 2곡 부르는 법을 만들어주세요(32)</div>\n        <div class=\"zx-v\">851</div>\n    </div>\n\n</div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex2"
    },
    {
      "label": "목록 한 줄 · 제목과 조회수",
      "file": "2.html",
      "markup": "<div class=\"zx-b\"><div class=\"zx-r\">\n        <div class=\"zx-t\">방금..뭐였음?ㅅㅂㅋㅋㅋㅋ(2)</div>\n        <div class=\"zx-v\">89</div>\n    </div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex2"
    }
  ],
  "뉴스": [
    {
      "label": "기사 전체형",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\">\n\n    <p class=\"news-brand\">\n      데일리 포커스\n      <span class=\"news-brand-sub\">NEWS</span>\n    </p>\n\n    <p class=\"news-category\">사회 &gt; 생활</p>\n\n    <h1 class=\"news-title\">\n      도심 야간 도서관 운영 확대…퇴근 후 이용객 발길 이어져\n    </h1>\n\n    <p class=\"news-subtitle\">\n      평일 운영 시간을 연장한 공공도서관이 늘면서 직장인과 학생들의 이용이 눈에 띄게 증가하고 있다.\n    </p>\n\n    <p class=\"news-meta\">\n      <span class=\"news-reporter\">김하늘 기자</span><br/>\n      입력 2026.07.22. 오후 8:30 · 수정 2026.07.22. 오후 9:10\n    </p>\n\n    <p class=\"news-summary\">\n      주요 도서관, 평일 밤 10시까지 운영 확대<br/>\n      열람실뿐 아니라 소규모 문화 프로그램도 마련\n    </p>\n\n    <div class=\"news-body\">\n      <p>\n        도심 공공도서관의 야간 운영이 확대되면서 퇴근 후 책을 읽거나 공부하려는 시민들의 발길이 이어지고 있다.\n      </p>\n\n      <p>\n        낮 시간에 방문하기 어려웠던 직장인과 대학생에게 새로운 생활 공간이 생겼다는 반응이다.\n      </p>\n\n      <p class=\"news-quote\">\n        “퇴근하고 잠시 머물 수 있는 조용한 공간이 생겨서 좋아요.”\n      </p>\n\n      <p>\n        도서관 측은 야간 방문객이 늘어난 만큼 좌석 현황과 프로그램 일정을 안내하고 귀가 시간대의 안전 관리도 강화할 계획이다.\n      </p>\n\n      <p class=\"news-caption\">\n        ▲ 야간 운영 중인 도심 공공도서관 자료실.\n      </p>\n    </div>\n\n    <p class=\"news-end\">\n      <span class=\"news-reporter\">김하늘 기자</span> · news@example.com\n    </p>\n\n    <p class=\"news-copyright\">\n      Copyright © 데일리 포커스. 무단 전재 및 재배포 금지.\n    </p>\n\n    \n    <div class=\"news-comments\">\n      <p class=\"news-comment-count\">\n        댓글 <strong>5</strong>\n        <span class=\"news-comment-sort\">공감순 · 최신순</span>\n      </p>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <span class=\"news-comment-best\">BEST</span>\n          <strong class=\"news-comment-name\">책읽는밤</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:18</span>\n        </p>\n        <p class=\"news-comment-text\">\n          퇴근하고도 도서관에 갈 수 있다니 좋네요. 이런 공간이 더 많아졌으면 해요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 128 · 비공감 2 · 답글 1</p>\n      </div>\n\n      <div class=\"news-reply\">\n        <p class=\"news-comment-meta\">\n          ↳ <strong class=\"news-comment-name\">느린산책</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:24</span>\n        </p>\n        <p class=\"news-comment-text\">\n          저도요. 집에 가기 전에 잠깐 책 읽고 오기 좋을 것 같아요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 36 · 비공감 0</p>\n      </div>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <strong class=\"news-comment-name\">구름한조각</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:31</span>\n        </p>\n        <p class=\"news-comment-text\">\n          야간에도 좌석 현황을 미리 확인할 수 있으면 좋겠어요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 64 · 비공감 0 · 답글 1</p>\n      </div>\n\n      <div class=\"news-reply\">\n        <p class=\"news-comment-meta\">\n          ↳ <strong class=\"news-comment-name\">푸른나무</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:36</span>\n        </p>\n        <p class=\"news-comment-text\">\n          운영 시간과 함께 홈페이지에 안내해 주면 편하겠네요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 19 · 비공감 0</p>\n      </div>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <strong class=\"news-comment-name\">동네주민</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:42</span>\n        </p>\n        <p class=\"news-comment-text\">\n          늦은 시간까지 운영하는 만큼 직원 근무 환경과 귀가 안전도 잘 챙겨 주세요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 51 · 비공감 1 · 답글 0</p>\n      </div>\n    </div>\n\n  </div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "기사 제목",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><h1 class=\"news-title\">\n      도심 야간 도서관 운영 확대…퇴근 후 이용객 발길 이어져\n    </h1></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "부제목",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><p class=\"news-subtitle\">\n      평일 운영 시간을 연장한 공공도서관이 늘면서 직장인과 학생들의 이용이 눈에 띄게 증가하고 있다.\n    </p></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "기자와 입력 시각",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><p class=\"news-meta\">\n      <span class=\"news-reporter\">김하늘 기자</span><br/>\n      입력 2026.07.22. 오후 8:30 · 수정 2026.07.22. 오후 9:10\n    </p></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "기사 요약",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><p class=\"news-summary\">\n      주요 도서관, 평일 밤 10시까지 운영 확대<br/>\n      열람실뿐 아니라 소규모 문화 프로그램도 마련\n    </p></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "기사 본문",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-body\">\n      <p>\n        도심 공공도서관의 야간 운영이 확대되면서 퇴근 후 책을 읽거나 공부하려는 시민들의 발길이 이어지고 있다.\n      </p>\n\n      <p>\n        낮 시간에 방문하기 어려웠던 직장인과 대학생에게 새로운 생활 공간이 생겼다는 반응이다.\n      </p>\n\n      <p class=\"news-quote\">\n        “퇴근하고 잠시 머물 수 있는 조용한 공간이 생겨서 좋아요.”\n      </p>\n\n      <p>\n        도서관 측은 야간 방문객이 늘어난 만큼 좌석 현황과 프로그램 일정을 안내하고 귀가 시간대의 안전 관리도 강화할 계획이다.\n      </p>\n\n      <p class=\"news-caption\">\n        ▲ 야간 운영 중인 도심 공공도서관 자료실.\n      </p>\n    </div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "인용문",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-body\"><p class=\"news-quote\">\n        “퇴근하고 잠시 머물 수 있는 조용한 공간이 생겨서 좋아요.”\n      </p></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "사진 설명",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-body\"><p class=\"news-caption\">\n        ▲ 야간 운영 중인 도심 공공도서관 자료실.\n      </p></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "댓글 묶음",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-comments\">\n      <p class=\"news-comment-count\">\n        댓글 <strong>5</strong>\n        <span class=\"news-comment-sort\">공감순 · 최신순</span>\n      </p>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <span class=\"news-comment-best\">BEST</span>\n          <strong class=\"news-comment-name\">책읽는밤</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:18</span>\n        </p>\n        <p class=\"news-comment-text\">\n          퇴근하고도 도서관에 갈 수 있다니 좋네요. 이런 공간이 더 많아졌으면 해요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 128 · 비공감 2 · 답글 1</p>\n      </div>\n\n      <div class=\"news-reply\">\n        <p class=\"news-comment-meta\">\n          ↳ <strong class=\"news-comment-name\">느린산책</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:24</span>\n        </p>\n        <p class=\"news-comment-text\">\n          저도요. 집에 가기 전에 잠깐 책 읽고 오기 좋을 것 같아요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 36 · 비공감 0</p>\n      </div>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <strong class=\"news-comment-name\">구름한조각</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:31</span>\n        </p>\n        <p class=\"news-comment-text\">\n          야간에도 좌석 현황을 미리 확인할 수 있으면 좋겠어요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 64 · 비공감 0 · 답글 1</p>\n      </div>\n\n      <div class=\"news-reply\">\n        <p class=\"news-comment-meta\">\n          ↳ <strong class=\"news-comment-name\">푸른나무</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:36</span>\n        </p>\n        <p class=\"news-comment-text\">\n          운영 시간과 함께 홈페이지에 안내해 주면 편하겠네요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 19 · 비공감 0</p>\n      </div>\n\n      <div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <strong class=\"news-comment-name\">동네주민</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:42</span>\n        </p>\n        <p class=\"news-comment-text\">\n          늦은 시간까지 운영하는 만큼 직원 근무 환경과 귀가 안전도 잘 챙겨 주세요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 51 · 비공감 1 · 답글 0</p>\n      </div>\n    </div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "댓글 수와 정렬",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-comments\"><p class=\"news-comment-count\">\n        댓글 <strong>5</strong>\n        <span class=\"news-comment-sort\">공감순 · 최신순</span>\n      </p></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "댓글 한 개",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-comments\"><div class=\"news-comment\">\n        <p class=\"news-comment-meta\">\n          <span class=\"news-comment-best\">BEST</span>\n          <strong class=\"news-comment-name\">책읽는밤</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:18</span>\n        </p>\n        <p class=\"news-comment-text\">\n          퇴근하고도 도서관에 갈 수 있다니 좋네요. 이런 공간이 더 많아졌으면 해요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 128 · 비공감 2 · 답글 1</p>\n      </div></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "답글",
      "file": "뉴스맥시멈.html",
      "markup": "<div class=\"news-wrap\"><div class=\"news-comments\"><div class=\"news-reply\">\n        <p class=\"news-comment-meta\">\n          ↳ <strong class=\"news-comment-name\">느린산책</strong>\n          <span class=\"news-comment-date\">2026.07.22. 21:24</span>\n        </p>\n        <p class=\"news-comment-text\">\n          저도요. 집에 가기 전에 잠깐 책 읽고 오기 좋을 것 같아요.\n        </p>\n        <p class=\"news-comment-reactions\">공감 36 · 비공감 0</p>\n      </div></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex25"
    },
    {
      "label": "기사 간단형",
      "file": "뉴스.html",
      "markup": "<div class=\"news-simple\">\n\n    <h1 class=\"news-simple-title\">\n      도심 야간 도서관 운영 확대…퇴근 후 이용객 발길 이어져\n    </h1>\n\n    <div class=\"news-simple-body\">\n      <p>\n        도심 공공도서관의 야간 운영이 확대되면서 퇴근 후 책을 읽거나 공부하려는 시민들의 발길이 이어지고 있다.\n      </p>\n\n      <p>\n        낮 시간에 방문하기 어려웠던 직장인과 대학생에게 새로운 생활 공간이 생겼다는 반응이다.\n      </p>\n\n      <p>\n        도서관 측은 야간 방문객이 늘어난 만큼 좌석 현황과 프로그램 일정을 안내하고 귀가 시간대의 안전 관리도 강화할 계획이다.\n      </p>\n    </div>\n\n    <p class=\"news-simple-reporter\">\n      <strong>김하늘 기자</strong>\n    </p>\n\n    \n    <div class=\"news-comments\">\n      <p class=\"news-comment-count\">댓글 <strong>4</strong></p>\n\n      <p class=\"news-comment\">\n        <strong class=\"news-comment-name\">책읽는밤</strong>\n        퇴근하고도 도서관에 갈 수 있다니 좋네요. 이런 공간이 더 많아졌으면 해요.\n      </p>\n\n      <p class=\"news-reply\">\n        ↳ <strong class=\"news-comment-name\">느린산책</strong>\n        저도요. 집에 가기 전에 잠깐 책 읽고 오기 좋을 것 같아요.\n      </p>\n\n      <p class=\"news-comment\">\n        <strong class=\"news-comment-name\">구름한조각</strong>\n        야간에도 좌석 현황을 미리 확인할 수 있으면 좋겠어요.\n      </p>\n\n      <p class=\"news-reply\">\n        ↳ <strong class=\"news-comment-name\">푸른나무</strong>\n        운영 시간과 함께 홈페이지에 안내해 주면 편하겠네요.\n      </p>\n    </div>\n\n  </div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "헤드라인 목록",
      "file": "뉴스.html",
      "markup": "<div class=\"news-list\">\n\n    <p class=\"news-list-head\">주요 뉴스</p>\n\n    <p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      도심 야간 도서관 운영 확대…퇴근 후 이용객 발길 이어져\n    </p>\n\n    <p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      주말 도심 곳곳에서 문화 행사…시민 참여 프로그램 마련\n    </p>\n\n    <p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      대중교통 막차 시간 연장 검토…심야 이동 편의 높인다\n    </p>\n\n    <p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      공공시설 휴게 공간 확대…무더위 쉼터도 추가 운영\n    </p>\n\n    <p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      지역 상권 활성화 사업 시작…소규모 점포 지원 확대\n    </p>\n\n  </div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "헤드라인 한 줄",
      "file": "뉴스.html",
      "markup": "<div class=\"news-list\"><p class=\"news-headline\">\n      <span class=\"news-headline-point\">●</span>\n      도심 야간 도서관 운영 확대…퇴근 후 이용객 발길 이어져\n    </p></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "블로그": [
    {
      "label": "글 전체",
      "file": "블로그.html",
      "markup": "<div class=\"blog-inline\">\n  <div class=\"blog-header\">\n    <div class=\"blog-title\">소라게는 도망치지 않는다</div>\n    <div class=\"blog-meta\">작성자: 이유진  |  2025.10.28</div>\n  </div>\n  <div class=\"blog-content\">\n    <p>오늘은 파도 소리가 유난히 잔잔했다.  \n    소라게는 여전히 같은 자리에 있었다.</p>\n    <blockquote>“도망치지 않아도 괜찮다.”</blockquote>\n    <p>누군가는 멀리 가고, 누군가는 그 자리를 지킨다.  \n    그리고 언젠가, 그 자리가 세상의 중심이 되기도 한다.</p>\n  </div>\n</div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex34"
    },
    {
      "label": "제목과 작성 정보",
      "file": "블로그.html",
      "markup": "<div class=\"blog-inline\"><div class=\"blog-header\">\n    <div class=\"blog-title\">소라게는 도망치지 않는다</div>\n    <div class=\"blog-meta\">작성자: 이유진  |  2025.10.28</div>\n  </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex34"
    },
    {
      "label": "본문",
      "file": "블로그.html",
      "markup": "<div class=\"blog-inline\"><div class=\"blog-content\">\n    <p>오늘은 파도 소리가 유난히 잔잔했다.  \n    소라게는 여전히 같은 자리에 있었다.</p>\n    <blockquote>“도망치지 않아도 괜찮다.”</blockquote>\n    <p>누군가는 멀리 가고, 누군가는 그 자리를 지킨다.  \n    그리고 언젠가, 그 자리가 세상의 중심이 되기도 한다.</p>\n  </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex34"
    }
  ],
  "나무위키": [
    {
      "label": "문서 전체",
      "file": "나무위키.html",
      "markup": "<div class=\"seojun-wiki\">\n    <div class=\"sjw-title\" role=\"heading\">서준</div>\n\n    <table class=\"sjw-info\">\n      <tbody>\n        <tr><th>나이</th><td>20세</td></tr>\n        <tr><th>신체</th><td>192cm(아직 성장 중), 88kg</td></tr>\n        <tr><th>국적</th><td>대한민국</td></tr>\n        <tr><th>등급</th><td>S급 에스퍼</td></tr>\n        <tr><th>계통</th><td>물리/속성계</td></tr>\n        <tr><th>분류</th><td>올라운더</td></tr>\n      </tbody>\n    </table>\n\n    <div class=\"sjw-section\" role=\"heading\"><span class=\"sjw-number\">1.</span> 개요</div>\n\n    <p class=\"sjw-text\">대한민국의 S급 에스퍼.</p>\n\n    <p class=\"sjw-text\">만 6세라는 이례적으로 어린 나이에 각성한 천재 에스퍼로, 물리계와 속성계 능력을 모두 높은 수준으로 다루는 올라운더.</p>\n\n    <p class=\"sjw-text\">어린 나이로 인해 오랫동안 실전 활동이 제한되어 있었음에도 국내에서 손꼽히는 유명 에스퍼로 성장했다.</p>\n\n    <p class=\"sjw-text\">성인이 된 이후 본격적인 활동을 시작할 것으로 기대받고 있었으나, 쌍둥이 형인 서현이 곧바로 페어 가이드를 찾은 것과는 달리 유의미한 매칭률을 보인 가이드가 없어 반 년째 제대로 된 에스퍼 활동을 하지 못하고 있으며…….</p>\n  </div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex23"
    },
    {
      "label": "프로필 정보표",
      "file": "나무위키.html",
      "markup": "<div class=\"seojun-wiki\"><table class=\"sjw-info\">\n      <tbody>\n        <tr><th>나이</th><td>20세</td></tr>\n        <tr><th>신체</th><td>192cm(아직 성장 중), 88kg</td></tr>\n        <tr><th>국적</th><td>대한민국</td></tr>\n        <tr><th>등급</th><td>S급 에스퍼</td></tr>\n        <tr><th>계통</th><td>물리/속성계</td></tr>\n        <tr><th>분류</th><td>올라운더</td></tr>\n      </tbody>\n    </table></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex23"
    },
    {
      "label": "항목 제목",
      "file": "나무위키.html",
      "markup": "<div class=\"seojun-wiki\"><div class=\"sjw-section\" role=\"heading\"><span class=\"sjw-number\">1.</span> 개요</div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex23"
    },
    {
      "label": "본문 문단",
      "file": "나무위키.html",
      "markup": "<div class=\"seojun-wiki\"><p class=\"sjw-text\">대한민국의 S급 에스퍼.</p></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex23"
    }
  ],
  "구글 검색": [
    {
      "label": "검색 화면",
      "file": "구글써치.html",
      "markup": "<div class=\"ggs-page\">\n\n    <p class=\"ggs-logo\">\n      <span class=\"ggs-blue\">G</span>\n      <span class=\"ggs-red\">o</span>\n      <span class=\"ggs-yellow\">o</span>\n      <span class=\"ggs-blue\">g</span>\n      <span class=\"ggs-green\">l</span>\n      <span class=\"ggs-red\">e</span>\n    </p>\n\n    <div class=\"ggs-panel\">\n\n      \n      <div class=\"ggs-search\">\n        <div class=\"ggs-search-icon\">⌕</div>\n        <div class=\"ggs-query\">강무진</div>\n        <div class=\"ggs-close\">×</div>\n      </div>\n\n      \n      <div class=\"ggs-list\">\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>비서 실장</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>프로필</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>경력</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>소속</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>최근 근황</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n      </div>\n    </div>\n\n  </div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex21"
    },
    {
      "label": "검색창",
      "file": "구글써치.html",
      "markup": "<div class=\"ggs-page\"><div class=\"ggs-panel\"><div class=\"ggs-search\">\n        <div class=\"ggs-search-icon\">⌕</div>\n        <div class=\"ggs-query\">강무진</div>\n        <div class=\"ggs-close\">×</div>\n      </div></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex21"
    },
    {
      "label": "추천 검색어 목록",
      "file": "구글써치.html",
      "markup": "<div class=\"ggs-page\"><div class=\"ggs-panel\"><div class=\"ggs-list\">\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>비서 실장</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>프로필</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>경력</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>소속</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n        <div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>최근 근황</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div>\n\n      </div></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex21"
    },
    {
      "label": "추천 검색어 한 줄",
      "file": "구글써치.html",
      "markup": "<div class=\"ggs-page\"><div class=\"ggs-panel\"><div class=\"ggs-list\"><div class=\"ggs-item\">\n          <div class=\"ggs-item-icon\">⌕</div>\n          <div class=\"ggs-item-text\">\n            강무진 <strong>비서 실장</strong>\n          </div>\n          <div class=\"ggs-arrow\">↖</div>\n        </div></div></div></div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex21"
    }
  ],
  "시스템·상태창": [
    {
      "label": "상태 알림",
      "file": "시스템.html",
      "markup": "<div class=\"ffl ffl-b ffl-rb\">\n  <div class=\"ffl-i\">\n    <div class=\"ffl-t\">고원</div>\n    <p>체력: 48%. 장시간의 전투로 체력이 크게 감소했습니다. 안전한 장소로 이동하여 충분한 휴식과 회복이 필요합니다.</p>\n  </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "호감도 알림",
      "file": "시스템.html",
      "markup": "<div class=\"ffl ffl-p\">\n  <div class=\"ffl-i\">\n    <div class=\"ffl-t\">호감도 상승</div>\n    <p>상대방이 당신에게 깊은 관심을 보이기 시작했습니다. 앞으로 선택하는 대화와 행동에 따라 관계가 달라질 수 있습니다.</p>\n  </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "퀘스트 안내",
      "file": "시스템.html",
      "markup": "<div class=\"ffl ffl-y\">\n  <div class=\"ffl-i\">\n    <div class=\"ffl-t\">퀘스트 안내</div>\n    <p>제한 시간 안에 북쪽 숲으로 이동하여 사라진 조사대의 흔적을 찾으십시오.</p><p> 임무를 완료하면 특별 보상이 지급됩니다.</p>\n    <p> 임무를 완료하면 특별 보상이 지급됩니다.</p>\n    <p> 임무를 완료하면 특별 보상이 지급됩니다.</p>\n    <p> 임무를 완료하면 특별 보상이 지급됩니다.</p>\n    <p> 임무를 완료하면 특별 보상이 지급됩니다.</p>\n    \n  </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "한 줄 시스템 메시지",
      "file": "1.html",
      "markup": "<div class=\"aboard sarcastic\">\n  <div class=\"atext\">[ SYSTEM ] : 이게 결과야, 만족하니?</div>\n</div>",
      "styles": [
        "epub.css",
        "game.css"
      ],
      "body": "",
      "scope": "ex1"
    },
    {
      "label": "기본 상태창",
      "file": "상태창.html",
      "markup": "<div class=\"sw\">\n  <div class=\"st\">\n    <div class=\"tt\">[ 상태창 ]</div>\n    <div class=\"ct\">\n      <p>신체 상태: 안정적</p>\n      <p>마력 흐름: 원활</p>\n      <p>새로운 스킬 &lt;빛의 검&gt;이 해금되었습니다.</p>\n      <p>에너지 코어 동기화율: 100%</p>\n      <p>데이터 업데이트 완료</p>\n    </div>\n  </div>\n</div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "상세 상태창 · 레벨과 능력치",
      "file": "상태창2.html",
      "markup": "<div class=\"rdsys rdsys-status\">\n    <p class=\"rdsys-name\">한서율</p>\n    <p class=\"rdsys-level\">각성자 · Lv. 17</p>\n    <p class=\"rdsys-hp\">820 / 1000</p>\n    <p class=\"rdsys-mp\">320 / 500</p>\n    <p class=\"rdsys-exp\">38%</p>\n    <p class=\"rdsys-str\">14</p>\n    <p class=\"rdsys-agi\">18</p>\n    <p class=\"rdsys-int\">21</p>\n    <p class=\"rdsys-luk\">9</p>\n    <p class=\"rdsys-trait\">푸른 잔향 ― 마력의 흔적을 감지한다.</p>\n  </div>",
      "styles": [
        "game.css"
      ],
      "body": "",
      "scope": "ex37"
    },
    {
      "label": "시스템 메시지와 보상",
      "file": "상태창2.html",
      "markup": "<div class=\"rdsys rdsys-message\">\n    <p class=\"rdsys-text\">숨겨진 조건을 달성했습니다.</p>\n    <p class=\"rdsys-reward\">스킬 포인트 +3</p>\n  </div>",
      "styles": [
        "game.css"
      ],
      "body": "",
      "scope": "ex37"
    },
    {
      "label": "퀘스트창",
      "file": "상태창2.html",
      "markup": "<div class=\"rdsys rdsys-quest\">\n    <p class=\"rdsys-text\">붕괴한 탑의 신호</p>\n    <p class=\"rdsys-condition\">자정 전까지 중앙 제어실에 도달하십시오.</p>\n    <p class=\"rdsys-reward\">희귀 장비 상자 ×1</p>\n  </div>",
      "styles": [
        "game.css"
      ],
      "body": "",
      "scope": "ex37"
    },
    {
      "label": "경고창",
      "file": "상태창2.html",
      "markup": "<div class=\"rdsys rdsys-warning\">\n    <p class=\"rdsys-text\">생명력이 10% 이하로 감소했습니다.</p>\n  </div>",
      "styles": [
        "game.css"
      ],
      "body": "",
      "scope": "ex37"
    }
  ],
  "게임": [
    {
      "label": "플레이어 전적표",
      "file": "게임.html",
      "markup": "<table class=\"dtable\">\n  <thead>\n    <tr>\n      <th>플레이어</th>\n      <th>Kill</th>\n      <th>Death</th>\n      <th>Assist</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td>양아들치카</td><td>0</td><td>6</td><td>0</td>\n    </tr>\n    <tr>\n      <td>Poierre</td><td>0</td><td>2</td><td>4</td>\n    </tr>\n    <tr>\n      <td>Thud</td><td>11</td><td>2</td><td>0</td>\n    </tr>\n    <tr>\n      <td>갬치</td><td>0</td><td>6</td><td>0</td>\n    </tr>\n    <tr>\n      <td>김대용똥뀨</td><td>0</td><td>4</td><td>0</td>\n    </tr>\n  </tbody>\n</table>",
      "styles": [
        "epub.css",
        "game.css"
      ],
      "body": "",
      "scope": "ex20"
    }
  ],
  "전화·통화": [
    {
      "label": "큰 수신 화면",
      "file": "빅수신.html",
      "markup": "<div class=\"boxcall vibrate\">\n    <p class=\"call_status\"></p>\n    <p class=\"call_name\">김 팀장</p>\n <p class=\"call_space\"><br/></p> <p class=\"call_space\"><br/></p>\n    <div class=\"call_icon\">\n        <div class=\"icon1\"></div>\n        <div class=\"icon2\"></div>\n    </div>\n</div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "연결 중",
      "file": "빅수신.html",
      "markup": "<div class=\"calltone\">\n  <p class=\"calltone-name\">해담 탐정님</p>\n  <p class=\"calltone-status\">연결 중..</p>\n</div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "작은 수신 화면",
      "file": "스몰수신.html",
      "markup": "<div class=\"call-block\">\n    <div class=\"call-info\">\n      <div class=\"call-name\">강견우 형</div>\n      <div class=\"call-status\">수신전화</div>\n    </div>\n    <div class=\"call-buttons\">\n      <div class=\"btn accept\">✔</div>\n      <div class=\"btn decline\">✕</div>\n      <span class=\"arrow\">⌄</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex38"
    },
    {
      "label": "수신자와 상태",
      "file": "스몰수신.html",
      "markup": "<div class=\"call-block\"><div class=\"call-info\">\n      <div class=\"call-name\">강견우 형</div>\n      <div class=\"call-status\">수신전화</div>\n    </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex38"
    },
    {
      "label": "수락·거절 버튼",
      "file": "스몰수신.html",
      "markup": "<div class=\"call-block\"><div class=\"call-buttons\">\n      <div class=\"btn accept\">✔</div>\n      <div class=\"btn decline\">✕</div>\n      <span class=\"arrow\">⌄</span>\n    </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex38"
    },
    {
      "label": "부재중 알림 전체",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n\n    <p class=\"notice-name\">채윤오</p>\n    <p class=\"notice-title notice-title-missed\"></p>\n\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">📞</span>\n      <span class=\"notice-text\">부재중 전화</span>\n      <span class=\"notice-count\">12</span>\n    </div>\n\n    <div class=\"notice-item notice-message\">\n      <span class=\"notice-icon\">💬</span>\n      <span class=\"notice-text\">부재중 메시지</span>\n      <span class=\"notice-count\">37</span>\n    </div>\n\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "부재중 전화 한 줄",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n    <p class=\"notice-title notice-title-missed\"></p>\n    <div class=\"notice-item\">\n      <span class=\"notice-icon\">📞</span>\n      <span class=\"notice-text\">부재중 전화</span>\n      <span class=\"notice-count\">12</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메시지 알림 한 줄",
      "file": "부재중알림.html",
      "markup": "<div class=\"notice-box\">\n    <p class=\"notice-title notice-title-missed\"></p>\n    <div class=\"notice-item notice-message\">\n      <span class=\"notice-icon\">💬</span>\n      <span class=\"notice-text\">부재중 메시지</span>\n      <span class=\"notice-count\">37</span>\n    </div>\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "연락처·명함": [
    {
      "label": "휴대폰 연락처",
      "file": "연락처.html",
      "markup": "<div class=\"ctz-phone\">\n\n    <div class=\"ctz-top\">\n      <div class=\"ctz-title\">연락처</div>\n      <div class=\"ctz-add\">＋</div>\n    </div>\n\n    <div class=\"ctz-search\">\n      <span class=\"ctz-search-icon\">⌕</span>검색\n    </div>\n\n    <div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㄱ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">강</div>\n        <div class=\"ctz-name\">강무진 비서 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">권</div>\n        <div class=\"ctz-name\">권형주 경호 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div>\n\n    <div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㅂ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">백</div>\n        <div class=\"ctz-name\">백한경</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">A</div>\n        <div class=\"ctz-name\">비서실A</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">B</div>\n        <div class=\"ctz-name\">비서실B</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div>\n\n    <div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㅅ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">수</div>\n        <div class=\"ctz-name\">수행 기사</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div>\n\n    <div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㅇ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">유</div>\n        <div class=\"ctz-name\">유모</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">윤</div>\n        <div class=\"ctz-name\">윤정원 책임 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div>\n\n    <div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㅈ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">재</div>\n        <div class=\"ctz-name\">재은 병원 박형선</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div>\n\n  </div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": "ex40"
    },
    {
      "label": "초성별 연락처 묶음",
      "file": "연락처.html",
      "markup": "<div class=\"ctz-phone\"><div class=\"ctz-section\">\n      <p class=\"ctz-letter\">ㄱ</p>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">강</div>\n        <div class=\"ctz-name\">강무진 비서 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n\n      <div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">권</div>\n        <div class=\"ctz-name\">권형주 경호 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div>\n    </div></div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": "ex40"
    },
    {
      "label": "연락처 한 줄",
      "file": "연락처.html",
      "markup": "<div class=\"ctz-phone\"><div class=\"ctz-section\"><div class=\"ctz-row\">\n        <div class=\"ctz-avatar\">강</div>\n        <div class=\"ctz-name\">강무진 비서 실장</div>\n        <div class=\"ctz-call\">☎</div>\n      </div></div></div>",
      "styles": [
        "sns.css"
      ],
      "body": "",
      "scope": "ex40"
    },
    {
      "label": "부서별 전화번호부",
      "file": "전화번호부.html",
      "markup": "<div class=\"contact-section\">\n    <h3>📒 부서별 연락처</h3>\n\n    <div class=\"contact-group\">\n      <div class=\"letter\"><span class=\"icon\">🅰️</span>A 부서</div>\n\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Alice Kim</span>\n        </div>\n        <span class=\"number\">010-1234-5678</span>\n      </div>\n\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Andrew Lee</span>\n        </div>\n        <span class=\"number\">010-3456-7890</span>\n      </div>\n    </div>\n\n    <div class=\"contact-group\">\n      <div class=\"letter\"><span class=\"icon\">🅱️</span>B 부서</div>\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Baek Ha</span>\n        </div>\n        <span class=\"number\">010-8765-4321</span>\n      </div>\n    </div>\n\n    <div class=\"contact-group\">\n      <div class=\"letter\"><span class=\"icon\">🌐</span>C 부서</div>\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Choi Ire</span>\n        </div>\n        <span class=\"number\">010-1122-3344</span>\n      </div>\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Chun Park</span>\n        </div>\n        <span class=\"number\">010-9988-7766</span>\n      </div>\n    </div>\n  </div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex47"
    },
    {
      "label": "부서 묶음",
      "file": "전화번호부.html",
      "markup": "<div class=\"contact-section\"><div class=\"contact-group\">\n      <div class=\"letter\"><span class=\"icon\">🅰️</span>A 부서</div>\n\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Alice Kim</span>\n        </div>\n        <span class=\"number\">010-1234-5678</span>\n      </div>\n\n      <div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Andrew Lee</span>\n        </div>\n        <span class=\"number\">010-3456-7890</span>\n      </div>\n    </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex47"
    },
    {
      "label": "전화번호 한 줄",
      "file": "전화번호부.html",
      "markup": "<div class=\"contact-section\"><div class=\"contact-group\"><div class=\"contact\">\n        <div class=\"info-left\">\n          <span class=\"profile\"></span>\n          <span class=\"name\">Alice Kim</span>\n        </div>\n        <span class=\"number\">010-1234-5678</span>\n      </div></div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex47"
    },
    {
      "label": "명함",
      "file": "명함.html",
      "markup": "<div class=\"bcv-wrap\">\n<div class=\"bcv-card\">\n  <div class=\"bcv-org\">국제생태환경관리협력위원회</div>\n  <div class=\"bcv-role\">상임위원 · 한국본부장</div>\n  <div class=\"bcv-name\">노바람</div>\n  <div class=\"bcv-phone\">010-xxxx-xxxx</div>\n</div>\n  </div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex30"
    }
  ],
  "이메일": [
    {
      "label": "메일 전체",
      "file": "이메일.html",
      "markup": "<div class=\"mail\">\n    <p class=\"mail-title\">이메일 제목</p>\n\n    <div class=\"mail-info\">\n        <p>보낸 사람: 김서현 &lt;sender@example.com&gt;</p>\n        <p>받는 사람: 이지우 &lt;reader@example.com&gt;</p>\n        <p>날짜: 2026년 10월 26일</p>\n    </div>\n\n    <div class=\"mail-body\">\n        <p>안녕하세요.</p>\n        <p>여기에 이메일 내용을 넣어 주세요.</p>\n        <p>문단이 추가되면 이렇게 이어서 넣으면 됩니다.</p>\n        <p>감사합니다.</p>\n    </div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "제목",
      "file": "이메일.html",
      "markup": "<div class=\"mail\"><p class=\"mail-title\">이메일 제목</p></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "발신 정보",
      "file": "이메일.html",
      "markup": "<div class=\"mail\"><div class=\"mail-info\">\n        <p>보낸 사람: 김서현 &lt;sender@example.com&gt;</p>\n        <p>받는 사람: 이지우 &lt;reader@example.com&gt;</p>\n        <p>날짜: 2026년 10월 26일</p>\n    </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "본문",
      "file": "이메일.html",
      "markup": "<div class=\"mail\"><div class=\"mail-body\">\n        <p>안녕하세요.</p>\n        <p>여기에 이메일 내용을 넣어 주세요.</p>\n        <p>문단이 추가되면 이렇게 이어서 넣으면 됩니다.</p>\n        <p>감사합니다.</p>\n    </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메일 목록",
      "file": "이메일.html",
      "markup": "<div class=\"mail-simple\">\n    <div class=\"ms-item\">\n        <p class=\"ms-name\">아찌누나</p>\n        <p>탐정님 제발 우리 아찌 살려 주세요ㅠㅠ\n            <span class=\"ms-date\">12.03 19:08</span>\n        </p>\n    </div>\n\n    <div class=\"ms-item\">\n        <p class=\"ms-name\">견탐</p>\n        <p>이 추운 날 집을 나간 생후 4개월 강아지\n            <span class=\"ms-date\">12.03 20:11</span>\n        </p>\n    </div>\n\n    <div class=\"ms-item\">\n        <p class=\"ms-name\">kimmarry</p>\n        <p>안녕하세요, 햄탐입니다. 오랜만이죠:)\n            <span class=\"ms-date\">12.03 22:30</span>\n        </p>\n    </div>\n\n    <div class=\"ms-more\">……</div>\n</div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "목록 한 줄",
      "file": "이메일.html",
      "markup": "<div class=\"mail-simple\"><div class=\"ms-item\">\n        <p class=\"ms-name\">아찌누나</p>\n        <p>탐정님 제발 우리 아찌 살려 주세요ㅠㅠ\n            <span class=\"ms-date\">12.03 19:08</span>\n        </p>\n    </div></div>",
      "styles": [
        "board.css",
        "bubble.css",
        "epub.css",
        "game.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "메일 헤더와 본문",
      "file": "메일2.html",
      "markup": "<div class=\"mail\">\n  <div class=\"mail_head\">\n    <p><span class=\"mail_label\">보낸 사람</span> : admin@hmcapital.com</p>\n    <p><span class=\"mail_label\">받는 사람</span> : user@email.com</p>\n    <p><span class=\"mail_label\">제목</span> : 면담 일정 안내</p>\n    <p><span class=\"mail_label\">날짜</span> : 2026-07-15 14:32</p>\n  </div>\n\n  <div class=\"mail_body\">\n    <p>안녕하세요.</p>\n    <p>7월 18일 오후 3시, HM캐피털 본사에서 면담이 예정되어 있습니다.</p>\n    <p>참석 가능 여부를 회신 부탁드립니다.</p>\n    <p>감사합니다.</p>\n  </div>\n</div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex29"
    },
    {
      "label": "보낸 사람·받는 사람·제목·날짜",
      "file": "메일2.html",
      "markup": "<div class=\"mail\"><div class=\"mail_head\">\n    <p><span class=\"mail_label\">보낸 사람</span> : admin@hmcapital.com</p>\n    <p><span class=\"mail_label\">받는 사람</span> : user@email.com</p>\n    <p><span class=\"mail_label\">제목</span> : 면담 일정 안내</p>\n    <p><span class=\"mail_label\">날짜</span> : 2026-07-15 14:32</p>\n  </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex29"
    },
    {
      "label": "메일 본문",
      "file": "메일2.html",
      "markup": "<div class=\"mail\"><div class=\"mail_body\">\n    <p>안녕하세요.</p>\n    <p>7월 18일 오후 3시, HM캐피털 본사에서 면담이 예정되어 있습니다.</p>\n    <p>참석 가능 여부를 회신 부탁드립니다.</p>\n    <p>감사합니다.</p>\n  </div></div>",
      "styles": [
        "sns.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex29"
    }
  ],
  "메모·편지": [
    {
      "label": "줄노트",
      "file": "줄메모.html",
      "markup": "<div class=\"linememo i\">\n\n    <p>회의 일정 : 7월 15일 오후 3시입니다. 이 문장은 길게 작성해서 자동으로 다음 줄로 넘어가는 경우에도 줄노트처럼 보이는지 확인하기 위한 예시 문장입니다.</p>\n\n  </div>",
      "styles": [
        "board.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex48"
    },
    {
      "label": "휴대폰 메모 · 목록",
      "file": "폰메모.html",
      "markup": "<div class=\"qp\"><div class=\"qs\"><div class=\"qa\">\n      <div class=\"qh\">📝 메모</div>\n      <div class=\"qb\">\n        <p>해야 할 일</p>\n        <ul>\n          <li>은행 송금 확인하기</li>\n          <li>리디북 파일 정리</li>\n          <li>점심 메뉴 고르기</li>\n           <li class=\"qempty\">쿨쿨</li>\n        </ul>\n        <p>💭 “기억은 기록보다 쉽게 흐려진다.”</p>\n      </div></div></div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "휴대폰 메모 · 제목만",
      "file": "폰메모.html",
      "markup": "<div class=\"qp\"><div class=\"qs\"><div class=\"qa\">\n      <div class=\"qh\">📝 메모</div>\n      <div class=\"qb\">\n        <p>해야 할 일</p>\n       \n\n      </div></div></div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "양피지 편지",
      "file": "레터.html",
      "markup": "<div class=\"letterbox\">\n    <p>그대에게 이 글을 남기노라.  \n    전쟁의 그림자가 다시 드리우나, 나의 마음은 흔들리지 않으리라.  \n    불길 속에서도 희망을 잃지 말라.</p>\n    <p>— 북쪽의 성에서, 아델하르트.</p>\n  </div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "봉인",
      "file": "레터.html",
      "markup": "<div class=\"seal\"></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "생활 알림": [
    {
      "label": "입금 알림",
      "file": "입금알림.html",
      "markup": "<div class=\"bank-alert\">\n  <div class=\"bank-header\">\n    💰 KB국민은행 알림\n  </div>\n  <div class=\"bank-body\">\n    <p><strong>입금 100,000원</strong></p>\n    <p>11/02 09:41 | 잔액 1,240,000원</p>\n  </div>\n</div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex44"
    },
    {
      "label": "알림 본문",
      "file": "입금알림.html",
      "markup": "<div class=\"bank-alert\"><div class=\"bank-body\">\n    <p><strong>입금 100,000원</strong></p>\n    <p>11/02 09:41 | 잔액 1,240,000원</p>\n  </div></div>",
      "styles": [
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": "ex44"
    },
    {
      "label": "긴급재난문자 목록",
      "file": "재난문자.html",
      "markup": "<div class=\"rdem-wrap\">\n\n    <div class=\"rdem-card\">\n      <p class=\"rdem-date\">(수) 오전 10:23</p>\n      <p class=\"rdem-subject\">긴급재난문자</p>\n      <p class=\"rdem-message\">[중대본]코로나19 감염위험은 다중이용시설에서 높아집니다. 시설·업소를 운영하는 사업주께서는 ▲출입자 관리 ▲마스크 착용 ▲소독과 환기 등 방역수칙을 준수해주세요.</p>\n    </div>\n\n    <div class=\"rdem-card\">\n      <p class=\"rdem-date\">(화) 오전 11:21</p>\n      <p class=\"rdem-subject\">긴급재난문자</p>\n      <p class=\"rdem-message\">[중대본]식사 시 ▲개인별 덜어먹기 ▲먹을 땐 말 없이 ▲말할 땐 마스크 쓰고 ▲식기·수저 위생관리 ▲식당 내 거리두기 준수로 코로나 감염위험을 줄일 수 있습니다.</p>\n    </div>\n\n    <div class=\"rdem-card\">\n      <p class=\"rdem-date\">(월) 오후 2:02</p>\n      <p class=\"rdem-subject\">긴급재난문자</p>\n      <p class=\"rdem-message\">[중대본]재활·요양·정신병원 등에서 집단발생이 계속됩니다. 종사자는 마스크 착용, 손씻기·소독, 환기, 모든 출입자 거리두기 등 방역수칙을 실천해주세요.</p>\n    </div>\n\n    <div class=\"rdem-card\">\n      <p class=\"rdem-date\">(일) 오전 8:30</p>\n      <p class=\"rdem-subject\">긴급재난문자</p>\n      <p class=\"rdem-message\">[중대본] 주말 종교활동 시 마스크 착용, 출입자 관리, 거리두기와 함께 소모임·식사 자제 등 방역수칙을 꼭 지켜주시기 바랍니다.</p>\n    </div>\n\n  </div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "재난문자 한 건",
      "file": "재난문자.html",
      "markup": "<div class=\"rdem-wrap\"><div class=\"rdem-card\">\n      <p class=\"rdem-date\">(수) 오전 10:23</p>\n      <p class=\"rdem-subject\">긴급재난문자</p>\n      <p class=\"rdem-message\">[중대본]코로나19 감염위험은 다중이용시설에서 높아집니다. 시설·업소를 운영하는 사업주께서는 ▲출입자 관리 ▲마스크 착용 ▲소독과 환기 등 방역수칙을 준수해주세요.</p>\n    </div></div>",
      "styles": [
        "board.css",
        "epub.css",
        "sns.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "휴대폰 잠금 화면",
      "file": "잠금화면.html",
      "markup": "<div class=\"glockscreen\">\n  <div class=\"gstatus-bar\">\n  <div class=\"gstatus-left\">📶 5G 🔊</div>\n    <div class=\"gstatus-right\">🔋 85%</div>  </div>\n\n  <div class=\"glock\">🔒</div>\n  <div class=\"gclock\"><div class=\"gtime\">09:41</div>\n    <div class=\"gdate\">11월 2일 토요일</div>  </div>\n  <div class=\"gbottom\">\n    <span>🔦</span><span>📷</span>\n  </div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    },
    {
      "label": "날짜와 시계",
      "file": "잠금화면.html",
      "markup": "<div class=\"glockscreen\"><div class=\"gclock\"><div class=\"gtime\">09:41</div>\n    <div class=\"gdate\">11월 2일 토요일</div>  </div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    }
  ],
  "승차권·출입증": [
    {
      "label": "승차권",
      "file": "기차표.html",
      "markup": "<div class=\"ticket\">\n  <div class=\"ticket-header\">\n    <div class=\"ticket-logo\">KTX EXPRESS</div>\n    <div class=\"ticket-date\">2025.10.28 (화)</div>\n  </div>\n\n  <div class=\"ticket-body\">\n    <div class=\"station\">\n      <div class=\"name\">서울</div>\n      <div class=\"time\">08:45 출발</div>\n    </div>\n    <div class=\"arrow\">→</div>\n    <div class=\"station\">\n      <div class=\"name\">남운</div>\n      <div class=\"time\">11:20 도착</div>\n    </div>\n  </div>\n\n  <div class=\"ticket-footer\">\n    <div>열차번호: S901 (솔빛호)</div>\n    <div>좌석: 3호차 12A</div>\n  </div>\n</div>",
      "styles": [
        "board.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex22"
    },
    {
      "label": "출발역과 도착역",
      "file": "기차표.html",
      "markup": "<div class=\"ticket\"><div class=\"ticket-body\">\n    <div class=\"station\">\n      <div class=\"name\">서울</div>\n      <div class=\"time\">08:45 출발</div>\n    </div>\n    <div class=\"arrow\">→</div>\n    <div class=\"station\">\n      <div class=\"name\">남운</div>\n      <div class=\"time\">11:20 도착</div>\n    </div>\n  </div></div>",
      "styles": [
        "board.css",
        "epub.css"
      ],
      "body": "",
      "scope": "ex22"
    },
    {
      "label": "방문자 출입증",
      "file": "출입증.html",
      "markup": "<div class=\"pass-page\">\n<p class=\"visitor-pass\">\n  <span class=\"vp-label\" lang=\"en\">VISITOR PASS</span>\n  <strong class=\"vp-name\">이태경</strong>\n</p>\n  </div>",
      "styles": [
        "board.css"
      ],
      "body": "",
      "scope": "ex50"
    }
  ],
  "TV": [
    {
      "label": "TV 화면",
      "file": "tv.html",
      "markup": "<div class=\"tv-frame stone\">\n  <div class=\"tv-screen\"><div class=\"tv-content\">\n  \n    </div></div><div class=\"tv-base\"></div></div>",
      "styles": [
        "epub.css"
      ],
      "body": "",
      "scope": ""
    }
  ]
};
  for (const [group, entries] of Object.entries(groups)) {
    for (const entry of entries) {
      entry.group=group;
      if (group==="유튜브") entry.videoPlayer=entry.markup.includes('<div class="wt">');
    }
  }

  // The play button is real XHTML in the editor and EPUB. It is a fixed
  // control; a ▶ anywhere else (for example in a title) is manuscript text.
  function isPlayerGlyph(el) {
    return el?.localName==="span" && el.classList.contains("wplay") && !el.childElementCount &&
      el.parentElement?.classList.contains("wt") && el.parentElement.parentElement?.classList.contains("wy") &&
      el.textContent.trim()==="▶";
  }
  function manuscriptText(root) {
    if (!root.querySelector(".wt > .wplay")) return root.textContent;
    const walker=root.ownerDocument.createTreeWalker(root,NodeFilter.SHOW_TEXT | NodeFilter.SHOW_CDATA_SECTION);
    const parts=[];let node;
    while ((node=walker.nextNode())) if (!isPlayerGlyph(node.parentElement)) parts.push(node.nodeValue);
    return parts.join("");
  }
  function restorePlayer(root,entry) {
    if (!entry.videoPlayer) return;
    const card=root.querySelector(".wy");
    if (!card) return;
    let screen=card.querySelector(":scope > .wt");
    if (!screen) {
      screen=card.ownerDocument.createElementNS(card.namespaceURI,"div");
      screen.setAttribute("class","wt");card.prepend(screen);
    }
    let play=screen.querySelector(":scope > .wplay");
    if (!play) {
      play=card.ownerDocument.createElementNS(card.namespaceURI,"span");
      play.setAttribute("class","wplay");screen.prepend(play);
    }
    play.classList.remove("bookie-ui-glyph");play.removeAttribute("aria-label");
    play.textContent="▶";
  }

  function sourceStyles() {
    return {
      "epub.css":typeof EPUB_CSS === "string" ? EPUB_CSS : "",
      "board.css":typeof BOARD_CSS === "string" ? BOARD_CSS : "",
      "game.css":typeof GAME_CSS === "string" ? GAME_CSS : "",
      "sns.css":typeof SNS_CSS === "string" ? SNS_CSS : "",
      "bubble.css":typeof BUBBLE_CSS === "string" ? BUBBLE_CSS : ""
    };
  }

  // Older examples and saved manuscript HTML use these class names. Keep the
  // user's new rules in place and share their declarations with those layouts.
  const previousLayoutClasses = new Map([
    ["board-system-box", ["aboard", {"board-sarcastic":"sarcastic"}]],
    ["board-system-text", ["atext"]],
    ["ticket-example", ["ex22", {"ticket-station-name":"name","ticket-station-time":"time","ticket-arrow":"arrow"}]],
    ["news-article-example", ["ex25"]],
    ["discord-example", ["ex26"]],
    ["mail-example", ["ex29", {"mail-panel":"mail"}]],
    ["blog-example", ["ex34"]],
    ["incoming-call-example", ["ex38", {"incoming-call-block":"call-block","incoming-call-info":"call-info",
      "incoming-call-name":"call-name","incoming-call-status":"call-status","incoming-call-buttons":"call-buttons",
      "incoming-btn":"btn","incoming-accept":"accept","incoming-decline":"decline","incoming-arrow":"arrow"}]],
    ["contact-list-example", ["ex47", {"contact-list-name":"name"}]]
  ]);

  // A few examples set their typography and spacing on ".exNN body".
  // The book embeds these examples in a local wrapper inside its own body.
  function wrapperStyles(styles) {
    // Mirror scoped body selectors in their original position, so conditional
    // rules and the user's normal cascade still govern embedded book excerpts.
    const token=/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\.ex(\d+)\s+body(?=\s*[,{])|\.([\w-]+)([\w.: >+~\t-]*)(?=\s*[,{])/g;
    return Object.fromEntries(Object.entries(styles).map(([name,css])=>[name,css.replace(token,(match,id,scope,descendants,offset)=>{
      const previous=previousLayoutClasses.get(scope);
      if (!id && !previous) return match;
      let i=offset;
      while (i>0) {
        if (/\s/.test(css[i-1])) i--;
        else if (css.slice(i-2,i)==="*/") i=css.lastIndexOf("/*",i-2);
        else break;
      }
      if (i && !/[{};,]/.test(css[i-1])) return match;
      if (id) return match+", div.bookie-preset-body-ex"+id;
      const [oldScope,inner]=previous;
      const oldChildren=inner ? descendants.replace(/\.([\w-]+)/g,(token,name)=>
        Object.hasOwn(inner,name) ? "."+inner[name] : token) : descendants;
      return match.trimEnd()+", ."+oldScope+oldChildren;
    })]));
  }

  // Use the same scope as a fragment embedded in a manuscript chapter.
  function exampleMarkup(entry) {
    let markup=entry.markup;
    const classes=[entry.body,entry.scope].filter(Boolean);
    classes.forEach((cls,i)=>{
      const bodyClass=i===0 && /^ex\d+$/.test(entry.scope) ? " bookie-preset-body-"+entry.scope : "";
      markup='<div class="'+cls+bodyClass+'">\n'+markup+'\n</div>';
    });
    return markup;
  }

  function exampleDocument(entry,markup=exampleMarkup(entry)) {
    const styles=wrapperStyles(sourceStyles());
    const css=entry.styles.map(name=>styles[name]).join("\n").replace(/<\/style/gi,"<\\/style");
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8">'+
      '<meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src data:; style-src &apos;unsafe-inline&apos;; base-uri &apos;none&apos;">'+
      '<style>'+css+'</style></head><body>'+markup+'</body></html>';
  }

  function findEntry(group,label,store=window.BookieTemplateStore) {
    return groups[group]?.find(entry=>entry.label===label) || store?.variants?.(group).find(entry=>entry.label===label);
  }
  window.BookieEffectCatalog={groups,findEntry,exampleMarkup,exampleDocument,wrapperStyles,isPlayerGlyph,manuscriptText,restorePlayer};
})();
