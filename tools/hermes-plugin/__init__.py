"""FETimes 스레드에서 "1,2,3" 처럼 번호를 받으면 글마다 댓글 하나씩 요약을,
"3 공유" 처럼 받으면 팀원에게 전할 문구를 스레드에 올린다.

둘 다 발행할 때 이미 만들어 두었으므로 AI 를 부르지 않고 바로 답한다.
번호가 아닌 말은 건드리지 않아 평소처럼 비서가 대답한다.

`hermes slack-blocks --file 파일.json` 명령도 더한다. `hermes send` 는 글만 보낼 수 있어서,
접었다 펴는 블록(container)이 든 메시지는 발행 프로그램들이 이 명령으로 보낸다.
"""
import json
import logging
import pathlib
import re
import urllib.request

logger = logging.getLogger(__name__)
HERE = pathlib.Path(__file__).resolve().parent
SLACK_POST = "https://slack.com/api/chat.postMessage"

FILLER = re.compile(r"(번째|번|글들?|기사|내용|요약|정리|자세히|설명|보여|알려|해|줘요?|주세요|줄래|좀|이랑|랑|하고|그리고|과|와|의|을|를|은|는|도|and)")
SHARE_FILLER = re.compile(r"(공유|팀원들?|팀|동료들?|에게|한테|에|용|으로|로|할게|할거야|할|거|싶어|싶은|문구|말투|써|만들어|복사)")
RANGE = re.compile(r"(\d+)\s*번?\s*(?:-|~|–|∼|〜|부터|에서)\s*(\d+)\s*번?(?:\s*까지)?")
ALL = re.compile(r"(전부|전체|모두|다)")


def parse_numbers(text, total):
    """번호만 담긴 메시지면 번호 목록을, 아니면 None 을 돌려준다."""
    text = re.sub(r"<@[^>]+>", " ", text or "").strip()
    if not text or len(text) > 80:
        return None
    numbers = []

    def expand(match):
        first, last = sorted((int(match[1]), int(match[2])))
        numbers.extend(range(first, min(last, first + 100) + 1))
        return " "

    rest = RANGE.sub(expand, text)
    numbers += [int(n) for n in re.findall(r"\d+", rest)]
    rest = FILLER.sub(" ", re.sub(r"\d+", " ", rest))
    if not numbers and ALL.search(rest):
        numbers, rest = list(range(1, total + 1)), ALL.sub(" ", rest)
    if not numbers or re.sub(r"[\s,.、·/&+#?!~]+", "", rest):
        return None
    return list(dict.fromkeys(numbers))


def parse_request(text, total):
    """(번호 목록, 공유 문구 요청 여부). 해당하지 않으면 (None, False)."""
    if "공유" not in (text or ""):
        return parse_numbers(text, total), False
    return parse_numbers(SHARE_FILLER.sub(" ", text), total), True


def load_articles(thread):
    """이 스레드가 알린 호의 글 목록. FETimes 스레드가 아니면 None."""
    root = pathlib.Path((HERE / "repo.txt").read_text(encoding="utf-8-sig").strip())
    threads = root / ".work" / "threads.json"
    if not thread or not threads.exists():
        return None
    date = json.loads(threads.read_text(encoding="utf-8")).get(str(thread))
    if not date:
        return None
    issue = json.loads((root / "public" / "issues" / f"{date}.json").read_text(encoding="utf-8"))
    path = root / ".work" / "shares" / f"{date}.json"
    shares = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    return [{**article, "share": shares.get(article["id"], "")} for section in issue["sections"] for article in section["articles"]]


def plain(text):
    return re.sub(r"\s+", " ", re.sub(r"[\[\]<>|*_~`]", " ", text)).strip()


def link(url):
    return url.replace("(", "%28").replace(")", "%29").replace(" ", "%20")


def render(articles, numbers):
    """글마다 댓글 하나씩 올릴 요약 목록."""
    known = [n for n in numbers if 1 <= n <= len(articles)]
    parts = []
    for number in known:
        article = articles[number - 1]
        lines = [f"**{number}. {plain(article['title'])}**"]
        lines += [f"• {plain(line)}" for line in article["summary"]]
        if article.get("excerptOnly"):
            lines.append("(공개된 소개글을 바탕으로 요약했습니다)")
        lines.append(f"🔗 [원문 보기]({link(article['url'])})")
        parts.append("\n".join(lines))
    if len(known) < len(numbers):
        parts.append(f"이 호에는 1번부터 {len(articles)}번까지 있습니다.")
    return parts


def render_shares(articles, numbers):
    """복사 단추가 생기도록 글마다 코드 블록 하나로 보낸다."""
    parts = []
    for number in numbers:
        text = articles[number - 1]["share"].replace("`", "'")
        parts.append(f"**{number}번**\n```\n{articles[number - 1]['url']} {text}\n```")
    return "\n".join(parts)


def ask_agent(articles, numbers):
    """미리 만들어 둔 문구가 없을 때 비서에게 대신 부탁하는 말."""
    chosen = "\n\n".join(f"{articles[n - 1]['url']}\n{plain(articles[n - 1]['title'])}\n" + "\n".join(articles[n - 1]["summary"]) for n in numbers)
    return ("아래 글을 팀원에게 공유할 문구로 써 줘. 도구는 쓰지 말고, 글마다 코드 블록 하나에 \"링크 문장\" 형식으로 두세 문장만 써. "
            "말투는 '~가 ~한다고 합니다. ~하더군요.'처럼 전해 주는 존댓말이고, 아래 내용에 없는 말은 넣지 마.\n\n" + chosen)


async def on_message(event, gateway, **_):
    source = event.source
    if getattr(source.platform, "value", "") != "slack":
        return None
    sent = 0
    try:
        articles = load_articles(source.thread_id)
        if not articles:
            return None
        raw = event.raw_message if isinstance(event.raw_message, dict) else {}
        numbers, share = parse_request(raw.get("text") or event.text, len(articles))
        if not numbers:
            return None
        replies = render(articles, numbers)
        known = [n for n in numbers if 1 <= n <= len(articles)]
        if share and known:
            if not all(articles[n - 1]["share"] for n in known):
                return {"action": "rewrite", "text": ask_agent(articles, known)}
            replies = [render_shares(articles, known)]
        for reply in replies:
            result = await gateway.adapters[source.platform].send(
                source.chat_id, reply, metadata={"thread_id": source.thread_id})
            if result.success:
                sent += 1
            else:
                logger.warning("FETimes 답글 실패: %s", result.error)
        if not sent:
            return None
    except Exception:
        logger.exception("FETimes 스레드 처리 실패")
        if not sent:
            return None
    return {"action": "skip", "reason": "fetimes-numbers"}


def post_blocks(path):
    """{channel, thread, text, blocks} 를 읽어 Slack 에 올린다. `hermes send` 와 같은 설정을 쓴다."""
    from gateway.config import Platform, load_gateway_config
    from hermes_cli.send_cmd import _load_hermes_env

    message = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
    _load_hermes_env()
    slack = load_gateway_config().platforms.get(Platform("slack"))
    token = str(getattr(slack, "token", None) or "").split(",")[0].strip()
    if not token:
        raise RuntimeError("Slack 연결 설정을 찾지 못했습니다")
    payload = {"channel": message["channel"], "text": message["text"], "blocks": message["blocks"],
               "unfurl_links": False, "unfurl_media": False}
    if message.get("thread"):
        payload["thread_ts"] = message["thread"]
    request = urllib.request.Request(SLACK_POST, data=json.dumps(payload).encode(), headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(request, timeout=60) as response:
        answer = json.load(response)
    if not answer.get("ok"):
        raise RuntimeError(f"{answer.get('error')} {answer.get('errors') or ''}".strip())
    return answer["ts"]


def blocks_command(args):
    try:
        answer = {"success": True, "message_id": post_blocks(args.file)}
    except Exception as error:
        answer = {"success": False, "error": f"{type(error).__name__}: {error}"[:500]}
    print(json.dumps(answer))
    raise SystemExit(0 if answer["success"] else 1)


def register(ctx):
    ctx.register_hook("pre_gateway_dispatch", on_message)
    try:
        ctx.register_cli_command("slack-blocks", help="접었다 펴는 블록이 든 메시지를 Slack 에 올린다",
                                 setup_fn=lambda parser: parser.add_argument("--file", required=True), handler_fn=blocks_command)
    except Exception:
        logger.exception("slack-blocks 명령 등록 실패")
