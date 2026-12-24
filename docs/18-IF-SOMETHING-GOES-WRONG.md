# 18. If something goes wrong

For the day somebody sees a page that isn't theirs, rounds disappear, the site breaks, or someone comes to harm. Harsh runs Purna, so all of this is his to do. Nobody is on call at night, and the pages say so.

Last gone through: 24 December 2026. Practised that day on a copy: shutting the door, and putting the database back, also after an accident that was itself a deletion. Never yet on the live site.

## How we'd hear of it

| From | What it tells us |
|---|---|
| [The daily look at the live site](https://github.com/harshbhx/purna/actions/workflows/live.yml) | It's down or shut, a page is missing, its database is empty, or the last build didn't go through. GitHub sends an email |
| The log: Cloudflare, Workers, `purna-family`, Logs | An error on our side, or too many wrong codes. It goes back 7 days at most |
| GitHub's secret scanning | A key got into the code. It also refuses a push with a key in it |
| Somebody who writes to us | A weakness ([what we ask them for](../SECURITY.md)), a page that isn't theirs, a round that's gone |

## The first hour

1. **Write down the time.** Every deadline below runs from the minute you noticed. Go on writing: what you saw, what you did, when.
2. **If something private may be leaking, or data is being spoiled, shut the door.** In Cloudflare: Workers, `purna-family`, Settings, Variables, set `SHUT` to `yes`, and deploy. Then set it in [`family/wrangler.toml`](../family/wrangler.toml) as well, because the next push goes by the file.
   - Any word but `no` shuts it, so a phone's "Yes" does too.
   - Nothing is read, saved, deleted or watched along any more. The site stays up, and rounds can be played.
   - Nobody loses a round in a browser, on a phone, a computer or a headset. What they save waits on that device for up to 60 days, and is sent once the door is open. Glasses with the Lens keep theirs only until Purna is closed on them.
   - `/api/v1/health` says it isn't well, so the daily look goes on failing until the door is open again.
3. **Was it the last release?** Go back first, and look for the reason afterwards. In Cloudflare: Workers, `purna-family`, Deployments, the one before, Rollback. It takes seconds. It can't go back to before 24 December 2026, when watching along came. The tables stay as they are, which is fine as long as every migration only adds. Then `git revert` the merge, or the next push brings the mistake back.
   - A push runs every unit test before it goes live, about five minutes. If that's too long, or a test is in the way that has nothing to do with it, end the first line of the commit's message with `[now]`.
   - [purna.byharsh.cv/commit.txt](https://purna.byharsh.cv/commit.txt) says which commit is live.
4. **Did a key get out?** The one for a therapist's link: the family stops the link. A family's invite: only **Delete everything** and a new page help, so tell them. Cloudflare or GitHub: make a new one in the account's settings and delete the old one. There are no keys in this repository, and none to Cloudflare in GitHub.
5. **Find out what happened, before the log forgets.** From when to when? Which address of the site? How many pages at most? The log holds no IP address, no name and no round. So it often can't say who, and "at most this many" is an honest answer.

## If rounds are gone, or wrong

Cloudflare can [put the whole database back](https://developers.cloudflare.com/d1/reference/time-travel/) to any minute of the last 30 days. Everything saved after that minute goes. Everything people deleted after it comes back, so it has to be deleted again: two commands do that.

1. Shut the door, as above.
2. Find the last minute when all was well.
3. In `family/`, run `npx wrangler login` and `npm run put-back -- before`. It writes down what people have deleted or stopped in the last 30 days.
   - **Was the deleting itself the accident,** a mistake in our code or somebody with other people's keys? Then that list has it too, and step 6 would delete it all again. Say from which minute it went wrong, and it's left out: `npm run put-back -- before --wrong-from 2027-03-03T10:00:00+05:30`.
4. Run the command it shows you, with your minute in it. Write down the bookmark it prints. With that, this can be undone.
5. If the tables have changed since that minute, run the last build again (Cloudflare, Workers, `purna-family`, Builds, Retry). It applies the missing migrations, and the next step needs them.
6. Run `npm run put-back -- after`. It deletes the same pages, rounds, notes and links again, and checks that they've gone.
7. Open the page of your own family, and look at `/api/v1/health`. Then open the door.
8. Tell everybody which hours are missing.

If the whole database has been deleted, Cloudflare can bring it back for 7 days (`cf d1 undelete`).

## Telling people

### Everybody

We know nobody's address. So we tell them on their page: fill in [`family/web/src/lib/tell-everyone.ts`](../family/web/src/lib/tell-everyone.ts) and push to `main`. About five minutes later, or two with `[now]` at the end of the commit's first line, it stands above every family's page, every therapist's and the whole site, in the language each is read in. Take it down after 30 days at the earliest, so that somebody who practises once a week has seen it.

Say five things, in plain words: what happened, what may come of it, what we've done, what they can do, and whom to ask. India's rules ask for the same five from May 2027, "through the user account". Here the page is the account.

Two beginnings, so nobody has to translate in the middle of the night. Change whatever isn't true. The translations are ours, and nobody who grew up with the language has read them yet.

**Somebody could see what isn't theirs**

| | |
|---|---|
| en | On DAY, other people could have seen the rounds, names and notes on some families' pages. We've closed the gap. You don't have to do anything, and you can delete your page at any time. Questions: harshbhx@gmail.com |
| es | El DÍA, otras personas pudieron ver las rondas, los nombres y las notas de algunas páginas de familia. Ya lo hemos corregido. No tienes que hacer nada, y puedes borrar tu página cuando quieras. ¿Preguntas? harshbhx@gmail.com |
| fr | Le JOUR, d’autres personnes ont pu voir les séances, les noms et les notes de certaines pages de famille. C’est corrigé. Vous n’avez rien à faire, et vous pouvez effacer votre page à tout moment. Des questions ? harshbhx@gmail.com |
| pt | Em DIA, outras pessoas podem ter visto as rodadas, os nomes e as anotações de algumas páginas de família. Já corrigimos. Você não precisa fazer nada, e pode apagar sua página quando quiser. Dúvidas? harshbhx@gmail.com |
| hi | DAY को दूसरे लोग कुछ परिवारों के पेज के राउंड, नाम और नोट देख सकते थे। यह गड़बड़ी अब ठीक कर दी गई है। आपको कुछ करने की ज़रूरत नहीं है, और आप जब चाहें अपना पेज मिटा सकते हैं। कोई सवाल हो तो लिखिए: harshbhx@gmail.com |
| gu | DAY ના રોજ બીજા લોકો કેટલાક પરિવારોનાં પેજ પરના રાઉન્ડ, નામ અને નોંધ જોઈ શકતા હતા. આ ખામી હવે સુધારી લીધી છે. તમારે કશું કરવાની જરૂર નથી, અને તમે જ્યારે ઇચ્છો ત્યારે તમારું પેજ ભૂંસી શકો છો. કોઈ પ્રશ્ન હોય તો લખો: harshbhx@gmail.com |

**Rounds are lost**

| | |
|---|---|
| en | Rounds saved on DAY between FROM and TO are gone, through a mistake of ours. Everything from before and after is there. We're sorry. |
| es | Las rondas guardadas el DÍA entre las FROM y las TO se han perdido por un error nuestro. Todo lo de antes y lo de después sigue ahí. Lo sentimos. |
| fr | Les séances enregistrées le JOUR entre FROM et TO sont perdues, à cause d’une erreur de notre part. Tout ce qui précède et tout ce qui suit est là. Nous en sommes désolés. |
| pt | As rodadas salvas em DIA, entre FROM e TO, se perderam por um erro nosso. Tudo o que veio antes e depois continua aqui. Sentimos muito. |
| hi | DAY को FROM से TO के बीच सेव किए गए राउंड हमारी गलती से मिट गए। उससे पहले और बाद का सब कुछ मौजूद है। हमें इसका अफ़सोस है। |
| gu | DAY ના રોજ FROM થી TO વચ્ચે સેવ કરેલા રાઉન્ડ અમારી ભૂલથી જતા રહ્યા છે. તે પહેલાંનું અને પછીનું બધું છે જ. અમે દિલગીર છીએ. |

### Those we know by name

A clinic in the pilot, the people running it, whoever funds it: by email, on the same day. In a study, the ethics committee's own rules come first.

### The authorities

Harsh isn't a lawyer, and nothing here is legal advice. Ask one, but don't let a deadline pass while you wait for the answer.

| Who | When they have to know | By when | How |
|---|---|---|---|
| [CERT-In](https://www.cert-in.org.in), India's computer emergency team | Somebody got in, or data leaked: its [list has 20 kinds of incident](https://www.linklaters.com/en/insights/blogs/digilinks/2022/may/india-new-and-onerous-cyber-security-framework-and-breach-reporting-obligations) | 6 hours | incident@cert-in.org.in, or 1800-11-4949 |
| India's Data Protection Board | [Any breach of personal data](https://www.dpdpa.com/dpdparules/rule7.html), from May 2027 | At once, and the details within 72 hours | The Board's own website |
| The data protection authority of every EU country where somebody affected lives, and the UK's | It may put them at risk | [72 hours](https://www.legislation.gov.uk/eur/2016/679/article/33) | Each has a form on its site. With nobody of ours in the EU, [telling one of them isn't enough](https://connectontech.bakermckenzie.com/european-data-protection-board-edpb-publishes-updated-guidelines-9-2022-on-personal-data-breach-notification-under-gdpr/) |

## If somebody was hurt, or nearly

1. Answer the same day. First ask whether they're all right, then what happened.
2. Take away whatever did it. A round is played on the device, so shutting the door doesn't stop it: change the page, or go back to an earlier release.
3. In the pilot, tell the investigator the same day. What happens next is theirs and the ethics committee's to decide.
4. Write it into [the risks](16-RISKS.md), with what has changed because of it.

## Afterwards

Within a week, say on [the news page](https://purna.byharsh.cv/updates) what happened, how many pages it touched, why, and what's different now. No names. Then change whatever in this list was wrong or missing.

## Practise it

Twice a year, on a copy: a page that somebody deletes, the database put back, the page gone again.

```bash
cd family && npx vite build
npx wrangler d1 migrations apply purna --local --persist-to .tmp/drill
npx wrangler dev --persist-to .tmp/drill                  # save two pages, then copy .tmp/drill: that's "ten o'clock"
npm run put-back -- before --local .tmp/drill             # after deleting one of them
npm run put-back -- after --local .tmp/drill              # after stopping the server and putting the copied folder back
npx wrangler dev --persist-to .tmp/drill --var SHUT:yes   # and with the door shut
```
