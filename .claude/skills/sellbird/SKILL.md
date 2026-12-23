---
name: sellbird
description: Sales outreach playbooks from Sellbird. Find and qualify prospects, write short personal cold emails and follow-ups, answer replies and objections, plan offers and booking calls, and draft LinkedIn or social posts. Use when the user wants to find clients, write or improve a cold email, sales email or follow-up, reply to a lead, handle "too expensive" or "not now", or plan outreach.
---

# Sellbird playbooks

The sales playbooks from [Sellbird](https://github.com/ethanplusai/sellbird), an open-source outreach app. This skill holds the playbooks only. The app (automatic prospecting, sending, reply handling and dashboard) is not installed: it runs on the user's own always-on computer.

## Rules that win over every playbook

1. **Draft, never send.** Leave emails as drafts and posts as text. Send, post, or contact anyone only when the user asks for that exact message to go out.
2. **Use only true facts.** Take claims from the user or the prospect's own public pages. The playbooks contain example lines about clients, results, savings, mutual contacts and referrals: use one only if the user confirms it is true. If a fact is missing, leave it out or ask.
3. **One "no" ends it.** Never write again to someone who declined or asked to stop. Check earlier messages first when an email tool is available.
4. **Do not automate LinkedIn** or scrape private profiles. Draft the text for the user to send.
5. **Never guess an address and present it as real.** Say where each address was found.
6. Say so if a playbook figure (reply rates and similar) is used: they are the author's claims, not checked here.

## Canada (CASL)

The playbooks cover the US and Europe. For recipients in Canada, or a sender in Canada, also check before drafting a first cold email:

- **Consent.** There must be express or implied consent. A published business address can count only if the person or business published it, it carries no "no unsolicited messages" note, and the message is relevant to their role or business. Being findable online is not enough.
- **Who is writing.** Include the sender's name, business, mailing address, and a phone, email or website that stays valid for at least 60 days.
- **A free, easy way to stop**, honoured at once and within 10 business days at the latest.
- Keep a note of where the address was found and when.

Source: [CRTC guidance on implied consent](https://crtc.gc.ca/eng/com500/guide.htm). This is not legal advice. Say plainly when consent looks doubtful.

## Pick a playbook

Read only what the job needs.

| Job | Read |
|---|---|
| Write a cold email or follow-up | [email_frameworks](playbooks/email_frameworks.md), then [signal_playbook](playbooks/signal_playbook.md) for the first line |
| Find prospects | [prospecting_tactics](playbooks/prospecting_tactics.md) |
| Decide who is worth contacting | [lead_qualification](playbooks/lead_qualification.md) |
| Several people at one company | [account_navigation](playbooks/account_navigation.md) |
| Reply to an interested lead, book a call | [offer_strategy](playbooks/offer_strategy.md), [sales_methodology](playbooks/sales_methodology.md) |
| Answer "too expensive", "not now", "we have someone" | [objection_handling](playbooks/objection_handling.md) |
| Sell to startup founders | [selling_to_startups](playbooks/selling_to_startups.md) |
| LinkedIn messages | [linkedin_outreach](playbooks/linkedin_outreach.md) |
| Social posts | [finished work](playbooks/social_finished_work.md), [customer questions](playbooks/social_customer_questions.md), [local and seasonal](playbooks/social_local_and_seasonal.md), [customer quotes](playbooks/social_proof.md), [lessons](playbooks/social_what_we_learned.md) |
| Rules for posting, and brand mentions | [posting_to_social](playbooks/posting_to_social.md), [brand_mentions](playbooks/brand_mentions.md) |

The cold email limits (60 words, no lists, no pitch) are for strangers. A message to someone already in conversation can be longer and can list meeting times.

## Reading the playbooks

They were written for the app. Where one mentions `sellbird` commands, `sellbird.yaml`, the dashboard, Outbox, Scout, `social_post_*` tools, or automatic sending, there is nothing to run here: do that step by hand or skip it. `product_knowledge.md` and `competitive_intel.md` do not exist here. Use what the user has said about their business, and ask for the one fact that is missing.

## Licence

`playbooks/` is copied unchanged from Sellbird commit b9787e4, AGPL-3.0-only. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
