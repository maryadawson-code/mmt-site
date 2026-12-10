---
title: "Hurry Up and Wait"
date: 2026-12-04
slug: hurry-up-and-wait
description: "In June, VA made post-quantum encryption mandatory for the ten machines that hold its keys. In August it certified a document explaining why VA cannot deliver it on its own. On Wednesday the National Security Agency told the country to hurry. Nothing in wide use is broken and no federal deadline has moved, but the upgrade every agency was just told to speed up runs through a federal validation line that averages 348 days, and there are three questions worth asking before that line gets longer."
author: "Mary Womack"
category: deep-dive
visibility: public
tags:
  - "post-quantum cryptography"
  - "cybersecurity"
  - "FIPS 140-3"
  - "cryptographic module validation"
  - "hardware security modules"
  - "zero trust"
  - "NSA advisory"
  - "medical devices"
  - "federal acquisition"
  - "Executive Order 14412"
agencies:
  - "VA"
  - "DoW"
  - "DHA"
  - "HHS"
  - "GSA"
canonical_url: "https://missionmeetstech.com/newsletter/hurry-up-and-wait/"
source: claude_newsletter_project
capture_corner_teaser: "This issue follows an order to hurry down to the line it has to stand in. Premium's Capture Corner and monthly Capture Intelligence Sheets track the validation queue, the VA key-hardware record, and the post-quantum calendar underneath it, with sourced action windows. It lives behind the paywall at missionmeetstech.com/pricing."
capture_corner:
  - "Pull the FAR proposed rule when it posts, due about December 19, and read NIST's revised validation process the same day. The rule defines who counts as a covered contractor, the evidence it accepts, the transition periods, and the flow-downs. The validation revision decides how fast a covered contractor's products can comply, so look for an interim acceptance path and any priority for post-quantum modules. One law firm calls the comment period contractors' best opportunity to shape what the rule requires."
  - "Watch two VA items. The products solicitation on NASA SEWP V still lists its date as unknown, and the notice went inactive October 11 with nothing in the record saying the buy was cancelled. The readiness assessment sits in the base period, and it is the first place an OEM firmware date would appear in a government document. If it reports a firmware date and a validation status, it becomes the reference other agencies' assessments are compared against."
  - "Put the questions in writing. For any HSM or PKI sustainment action, ask for the manufacturer's post-quantum firmware date and whether that firmware has been submitted for FIPS 140-3 validation. Ask DHA which systems are designated national security systems for the January 1, 2027 gate, and mark February 1, 2027, the date the Senate Armed Services Committee's report language sets for a briefing on DHA cybersecurity. Ask a teammate or supplier which modules hold a certificate that covers post-quantum algorithms, by certificate number."
---

![Illustration of an hourglass packed with navy hardware modules jammed at a narrow neck, which is clamped by a red band labeled FIPS 140-3. One module has made it through to the bottom chamber.](/images/newsletter/2026-12-04/the-validation-line.png)

# Hurry Up and Wait

*In June, VA made post-quantum encryption mandatory for the ten machines that hold its keys. In August it certified a document explaining why VA cannot deliver it on its own. On Wednesday the National Security Agency told the country to hurry. Nothing in wide use is broken and no federal deadline has moved, but the upgrade every agency was just told to speed up runs through a federal validation line that averages 348 days, and there are three questions worth asking before that line gets longer.*

Friends,

In June, the Department of Veterans Affairs told industry that post-quantum encryption was now "a mandatory enterprise requirement" for the ten machines that hold the keys behind its clinical and administrative systems. [1]

On August 25, VA certified a second document. It says only the manufacturer can make those machines post-quantum, and that firmware from anyone else would void the federal certificate they carry. [2]

On Wednesday, the National Security Agency told the owners of the country's most sensitive systems to "immediately accelerate." [3]

Soldiers have a name for an order like that. Hurry up and wait.

Two weeks ago I wrote about those ten machines and the dates the government has attached to the encryption inside them. [4] The August document was not in that issue, and it changes what Wednesday's order means for anyone who runs a federal health system, buys for one, or sells to one.

## What Wednesday changed

Post-quantum cryptography is the replacement for the public-key encryption behind nearly every login, certificate, and software update in use today. A large enough quantum computer could break the current kind. None is known to exist, and the government's plan has been to finish the swap before one does. [5]

Matthew Prince, who runs Cloudflare, said his company had been briefed on something and that "this is no longer a drill." Rob Joyce, who used to direct cybersecurity at NSA, read the same advisory and told people not to cancel their weekend. "There is no break of RSA," he said. "This is a strategic call to arms. It is not a tactical emergency." [6]

Both men are right. No encryption in wide use was shown to be broken this week, and no federal deadline moved. Agencies still have until December 31, 2030 to move their high-value systems to post-quantum key establishment and until December 31, 2031 for digital signatures. [7] In a joint statement, the Office of the National Cyber Director, NSA, and CISA said recent advances "do not present an immediate and widespread threat." [8]

The same statement explains the nerves. AI companies, it says, "have disclosed discoveries that impact the security of some cryptography currently in use." [8] It does not say which companies, which discoveries, or which cryptography, and NSA did not say what prompted the new urgency. [6] Within a day, eight technology companies that compete on nearly everything had signed one statement urging everyone else to "accelerate the migration as soon as possible." [9]

Two things happened in one week, and they are easy to run together. Anthropic published research on November 30 describing a theoretical quantum attack on the mathematics under two of the new post-quantum standards, and a review group of 21 cryptographers concluded that it "falls far short of compromising the current NIST standards." [10] The other thing is whatever the companies told the government in private. A U.S. official told the Wall Street Journal that the NSA warning concerns a different discovery from the published one, and that account rests on one unnamed source. [11]

A warning without an emergency still has a clock. Encrypted data copied today can be read once the means exist, and a health record stays sensitive for the patient's lifetime, a point the cybersecurity center at HHS made about this sector in 2022. [12] My read is that Wednesday changed one quantity, the amount of slack the government is willing to assume. The dates are the same and the margin behind them is thinner.

## A break in sixty hours

The margin is thinner because discovery got faster, and the public record has an example. In July, two Anthropic researchers working with one of the company's AI models found an attack on HAWK, a candidate in NIST's search for additional post-quantum signatures. The work took about 60 hours and about $100,000 in usage fees. Another cryptographer confirmed it independently in about five hours, and HAWK's authors withdrew the scheme the next day. [13]

Nothing in service was touched. HAWK had never been standardized or fielded, the attack weakened it without making it easy to break, and the three standards NIST finalized in 2024 were unaffected. [13] The process worked the way it is supposed to, with a weak candidate failing in public before anyone had bought it.

It took 60 hours to find the flaw, five to confirm it, and one day to retire the scheme. RSA runs on a different clock. The quantum algorithm that threatens it was published in 1994, and NIST's schedule disallows it after 2035, which makes 41 years from warning to retirement. [14] The difference between one day and 41 years is deployment. HAWK was fielded nowhere, and RSA is in nearly everything.

## The line

The replacement algorithms have been ready since August 2024. [15] What an agency buys, though, is a module: a chip, an appliance, or a software library that performs the cryptography. Federal buyers generally need that module to hold a certificate from NIST's validation program, showing it was tested against the standard known as FIPS 140-3. [16]

The R Street Institute counted 203 modules waiting in that line, an average wait of 348 days, and a staff of about 35. As of September, 25 months after the standards were final, the program had issued 16 certificates for post-quantum modules. [16] The people in that office do exacting work, and the line is long in part because the government has asked for its whole inventory of cryptography to change inside a decade.

The break in HAWK was confirmed in five hours. A module waits 348 days, on average, for its certificate, so one that entered the line this morning would come out around November 17, 2027. Run it the other way, and a product meant to hold its certificate by the start of fiscal 2028 needed to be in line by the middle of this past October. The first hard gate arrives four weeks from today: on January 1, new acquisitions for national security systems must meet NSA's post-quantum suite. [17]

Companies that set their own schedules have already moved. Cloudflare pulled its target for being fully post-quantum from 2029 to 2027 this week. [18] A federal buyer generally cannot follow until the product it wants holds a certificate.

The government has seen this coming. The executive order told NIST to speed the validation program up, and the revised process is due around December 19, the same day as the proposed acquisition rule that would bind contractors. That rule had not appeared in the Federal Register as of Thursday. [7][19] And on November 6 the General Services Administration posted a market research notice titled "Post Quantum Cryptography (PQC) Readiness and Validation Status," asking vendors which products exist and where each one stands. [20]

The government's own storefront is asking industry where the certificates are.

## What VA's document says

The ten machines are hardware security modules, locked boxes that hold an organization's most sensitive keys and do their signing inside themselves so the keys never leave. VA's own description of what happens when one fails is that it "interrupts authentication and encryption for clinical and administrative systems across the enterprise." [2] In plain terms, people stop being able to sign in.

VA's June request drew 22 responses, and the department split the work. [2][21] On September 17 it awarded the services piece to Greenbrier Government Solutions of Oceana, West Virginia, for $10,321,363.88, under a set-aside for service-disabled veteran-owned small businesses. [22] The products piece, the maintenance and firmware and licensing for the machines themselves, went a different way. The August 25 document is a brand-name justification limiting that buy to one manufacturer's product, the Thales TCT Luna Network HSM. [2]

By the justification's account, no third party can put a NIST post-quantum implementation into a validated Thales module. Firmware from anyone else would void the module's FIPS 140-3 Level 3 certificate. That leaves the manufacturer. Post-quantum cryptography will arrive in its firmware, "where technically supported by the OEM," and the contract's base period buys an assessment of how ready the fleet is. [2]

VA made post-quantum readiness mandatory in June. As I read the August file, the schedule for meeting it sits with a manufacturer and a validation line.

VA's contracting staff did careful work here, and the logic holds. No agency should want a third party hand-modifying the machines that authenticate a hospital system, and a certificate that can be voided is a certificate doing its job. The same logic reaches most of the government, because validated hardware is what federal buyers are generally required to use, and a certificate covers a specific version of a module. An agency's readiness date is its vendor's firmware date plus whatever time that firmware spends in line.

The wait protects something. Two weeks ago I wrote about a week in which Microsoft, the FAA, JPMorgan Chase, and NSA's own classified network each went down, and each owner traced the failure to a change made on purpose to a running system. [4] New firmware on the machines behind a hospital system's sign-ins is that kind of change. My read is that the fix is a faster line with the testing left intact.

The products buy itself has not moved. The notice lists the solicitation date as unknown and went inactive on October 11. [21]

## The last deadline like this one

Washington has set a signature deadline before. OMB told federal domains to adopt DNSSEC, the signing standard for internet addresses, by December 2009, and by Ryan Hurst's account in an analysis of this week's advisory, federal domains still lack proper signatures nearly 17 years later. [23]

What a wait like that can cost showed up in 2012, in a different corner of cryptography. Researchers had demonstrated in 2004 that the MD5 hash function could be made to produce collisions, and eight years later the malware known as Flame used one to forge a Microsoft code-signing certificate, so that its code appeared to carry Microsoft's own signature. [24] The break was old news to cryptographers by then, and MD5 was still signing certificates somewhere it mattered.

Signatures are the hard half of this migration. Encryption in transit keeps a conversation private, and the commercial web has moved a long way on it. A signature tells a machine whose software it is about to run, and NSA named firmware and roots of trust on Wednesday as hard to update. [3] Past migrations of this kind took 10 to 20 years. [25] The executive order allows five for signatures.

## The longest tail is in the hospital

A hospital's cryptography lives mostly in equipment the hospital did not write and cannot patch. Forescout examined more than 2.5 million devices at more than 50 health delivery organizations and found post-quantum support in the encrypted web connections of 5.6 percent of connected and medical devices and 0.8 percent of operational technology. [26] It rated regulated medical devices "low" for crypto-agility and concluded that at the current pace they are unlikely to be fully migrated "this decade." [26] That is a vendor's study and I weigh it as one, but the direction fits equipment that stays in service for a decade or more.

A medical device's firmware is signed by its maker and cleared by the FDA, so changing the key that signs it passes through the manufacturer's regulatory change control before it reaches any hospital's maintenance window. I expect devices to be the last class to migrate. For years the realistic control will be the last item on NSA's list: document the gap, isolate the device, and watch it. [27]

Military medicine answers to two calendars. National security systems follow NSA's schedule, with the January 1 acquisition gate, and the rest of government follows OMB's, with migration plans that were due October 22 and the 2030 date behind them. [5][17] The Department of War's own strategy wants every system able to support post-quantum cryptography by December 31, 2030 and using it a year later. [28] I have not found a public count of the military health systems that carry the national security designation. For the ones that do, Wednesday's advisory was addressed to their owners.

Civilian hospitals have no post-quantum rule at all. No HHS regulation requires it today, and the proposed overhaul of the HIPAA Security Rule cites the federal quantum-readiness guidance in its references and goes no further. [29] As of Thursday afternoon I had found no statement on the advisory from VA, DHA, or HHS. The American Hospital Association sent it to its member hospitals that day. [30]

## Three questions for Monday

If you own a system, the question is which of your cryptography you cannot change yourself, and who can. That is what an inventory is for, and it is the first action on NSA's list. [27] GAO reported in October that none of the 24 major agencies it reviewed had fully addressed the practices the migration depends on, and agency plans were due to OMB on October 22 with no public count of how many arrived. [5][31] VA's answer for ten machines fit in one justification.

If you sign or manage the contract, the question goes to the manufacturer, and it has two parts. When does its post-quantum firmware ship, and when was that firmware submitted for validation? Every sustainment option exercised between now and 2030 is a chance to get both dates in writing. VA's file already contains a first step, the readiness assessment in the base period. [2]

The Department of War's strategy says "PQC proxy solutions" will be avoided, which I take to mean the cryptography has to live in the module and the module has to be validated. [28] DHA has a date to work toward. The Senate Armed Services Committee's report on next year's defense bill directs a briefing on its cybersecurity by February 1, citing the integrity of network-connected medical devices. [32]

The same two dates belong in the next medical device purchase. Health-ISAC published security baselines for medical technology in August that treat encryption as one of nine capability domains and reference post-quantum cryptography. It calls them "a decision support resource, not a certification standard," which still gives a buyer something to point to today. [33]

Contractors have a question about their own shelf: which of the modules they sell or depend on hold a post-quantum certificate today, and which are still in line. The proposed acquisition rule due around December 19 will say who counts as a covered contractor, and one law firm calls the comment period contractors' "best opportunity" to shape what it requires. [7][34] Guidance on a cryptographic bill of materials is due about three months after that, and assessors for CMMC and FedRAMP have started mapping post-quantum cryptography onto controls they already audit. [7][19] I expect the bill of materials to show up in solicitations soon after.

Some of the work needs no certificate from anyone. Hybrid key exchange, the second action on NSA's list, pairs an established algorithm with a post-quantum one so that a weakness in either leaves the connection protected by the other, and NIST's October report allows hybrid modes inside a FIPS validation. [14][27][35] Isolating what cannot be upgraded is available today too.

Two parties can shorten the line itself. NIST's revised validation process is due around December 19, and the most useful thing it could publish alongside is the wait for post-quantum modules as a number, updated every quarter. [7][19] A line with a posted wait gets managed. The size of the office is a question for Congress. One published estimate puts the cost of migrating the government's non-national-security systems at about $7.1 billion, and about 35 people, by R Street's count, validate the modules that money will buy. [16][36]

A soldier who enlists this year will have a medical record that outlasts every federal deadline in this migration by half a century. The record is being written under encryption with a retirement date, and whatever is copied before the replacement arrives stays readable. [4]

On Monday morning a nurse at a VA medical center will sign in to a workstation, and the trust behind that login will run back to ten machines whose next upgrade depends on a manufacturer's firmware and a federal certificate. The veteran in the exam room will never see any of it, and is counting on someone to have asked the manufacturer for a date.

Let's roll.

— Mary

Mission Meets Tech

---

*The views expressed in this newsletter are my own and do not represent the official position of any organization. This content is for informational purposes only.*

---

## MMT Premium

This issue follows an order to hurry down to the line it has to stand in. Premium's Capture Corner and monthly Capture Intelligence Sheets track the validation queue, the VA key-hardware record, and the post-quantum calendar underneath it, with sourced action windows.

**Founding Member rate: $199/year**, locked permanently for the first 100 subscribers.

**Standard rate:** $249/year or $29/month.

Premium adds 48-hour early access to deep-dive analysis, monthly Capture Intelligence Sheets with sourced action windows, direct Q&A access (reply to any premium issue), and tool discounts: ProposalPulse $14.99 per assessment, MarketPulse $35 per brief.

**Subscribe at missionmeetstech.com/pricing.**

---

## Sources

[1] Department of Veterans Affairs, Zero Trust Encryption request for information, 36C10B26Q0474, June 2026. Source for: the ten hardware security modules under VA public key infrastructure and key management, and post-quantum readiness as "a mandatory enterprise requirement for all HSM infrastructure." https://sam.gov/opp/cefe37153fc54c809ca8274983691bb5/view

[2] Department of Veterans Affairs, brand-name justification for hardware security module sustainment, project VA-26-00027030, certified August 25, 2026. Source for: the limitation to Thales TCT Luna Network HSM maintenance, firmware, and partition licensing; the statements that no third party can put a NIST post-quantum implementation into a validated Thales module and that non-OEM firmware would void the FIPS 140-3 Level 3 certificate; post-quantum cryptography by OEM firmware "where technically supported by the OEM"; the readiness assessment in the base period; a gateway failure that "interrupts authentication and encryption for clinical and administrative systems across the enterprise"; and, with the presolicitation, 22 responses to the June request. Reading the schedule as resting with the manufacturer and the validation line, and the description of a VA sign-in as depending on these machines, are the author's. https://sam.gov/api/prod/opps/v3/opportunities/resources/files/38db415daabf4e81bd4846c859b70e3f/download

[3] National Security Agency, press release advising an immediate transition to post-quantum cryptography, December 2, 2026. Source for: the direction to national security system owners and contractors to "immediately accelerate" the transition, and firmware and roots of trust as hard to update. https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/

[4] Mission Meets Tech, "The Week Everything Broke," November 20, 2026. Source for: the earlier account of the federal post-quantum dates and the ten hardware security modules behind VA's key infrastructure; the November outages at Microsoft, the FAA, JPMorgan Chase, and NSANet, each traced by its owner to a deliberate change; and encrypted data copied now remaining readable later.

[5] Office of Management and Budget, Memorandum M-26-15, June 24, 2026; Rosetta Quantum, analysis of the executive order; and Quantum.world, report on the plan deadline. Source for: a quantum computer able to break current public-key encryption being "not yet known to exist"; agency migration plans due about October 22, 2026; the memorandum not applying to national security systems; and no public tally of plans received. https://www.whitehouse.gov/wp-content/uploads/2026/06/M-26-15-Execution-of-the-Migration-to-Post-Quantum-Cryptography.pdf and https://rosettaquantum.com/blog/what-does-the-us-post-quantum-executive-order-actually-require-and-who-does-it-reach-en/ and https://quantum.world/news/federal-pqc-plan-deadline-passes-compliance-unclear

[6] Breaking Defense, report on the NSA advisory, December 2026. Source for: Cloudflare chief executive Matthew Prince on being briefed and "this is no longer a drill"; former NSA cybersecurity director Rob Joyce, "There is no break of RSA," "This is a strategic call to arms. It is not a tactical emergency," and his advice not to cancel evening and weekend plans; and NSA not specifying what prompted the new urgency. https://breakingdefense.com/2026/12/nsa-urges-immediate-shift-to-post-quantum-encryption-for-national-security-systems/

[7] Executive Order 14412, "Securing the Nation Against Advanced Cryptographic Attacks," June 22, 2026, as published in the Federal Register. Source for: post-quantum key establishment for high-value assets and high-impact systems by December 31, 2030 and signatures by December 31, 2031; the direction to accelerate the Cryptographic Module Validation Program; the direction to the FAR Council to publish a proposed rule within 180 days covering contractors; and guidance on a cryptographic bill of materials within 270 days. The December 19, 2026 and March 19, 2027 dates are computed from the order. https://www.federalregister.gov/documents/full_text/html/2026/06/25/2026-12909.html

[8] Office of the National Cyber Director, National Security Agency, and Cybersecurity and Infrastructure Security Agency, joint statement on recent advances in cryptographic research, December 2, 2026. Source for: companies having "disclosed discoveries that impact the security of some cryptography currently in use" and the assessment that recent advances "do not present an immediate and widespread threat to that cryptography." The statement's own term for the companies is "SI companies." https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/

[9] Fortune, report on the joint industry statement, December 3, 2026, and Axios, December 3, 2026. Source for: Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle backing the guidance and urging organizations to "accelerate the migration as soon as possible." https://fortune.com/2026/12/03/amazon-apple-openai-anthropic-and-other-top-ai-and-tech-companies-urge-moving-to-stronger-encryption-as-soon-as-possible-in-rare-joint-statement/ and https://www.axios.com/2026/12/03/tech-giants-join-us-in-urgent-encryption-warning

[10] Cryptography Incident Review Group, statement on the Anthropic lattice papers, and Quantum Computing Report, report on the publication, November 30, 2026. Source for: Anthropic's publication of a quantum algorithm targeting the module-lattice problems behind ML-KEM and ML-DSA; the group's 21 cryptographers; and its assessment that the attack "falls far short of compromising the current NIST standards." https://cirg.org/statements/1/ and https://quantumcomputingreport.com/anthropic-publishes-ai-discovered-quasi-polynomial-quantum-algorithm-for-structured-lattices/

[11] Wall Street Journal, report on the NSA advisory, December 2026. Source for: a U.S. official's statement that the NSA warning concerns a different discovery from Anthropic's published lattice work. Single unnamed source. https://www.wsj.com/tech/ai/nsa-urges-immediate-cryptographic-upgrade-citing-ai-and-quantum-advances-da78cdfc

[12] Department of Health and Human Services, Health Sector Cybersecurity Coordination Center, briefing on quantum cryptography and the health sector, 2022. Source for: the long-lived sensitivity of health records as a reason the sector is exposed to data copied now and decrypted later. https://www.hhs.gov/sites/default/files/quantum-cryptography-and-health-sector.pdf

[13] LaMarr Labs, "Why HAWK Was Withdrawn," and Sectigo, event summary of the HAWK attack. Source for: the July 2026 attack by Anthropic researchers working with the Claude Mythos Preview model for about 60 hours and about $100,000 in API cost; independent confirmation within about five hours; the HAWK team's withdrawal the next day; HAWK never having been standardized or deployed; the attack remaining exponential-time; and ML-KEM, ML-DSA, and SLH-DSA being unaffected. https://fieldguide.lamarrlabs.com/Why-HAWK-Was-Withdrawn and https://hasitbeenpwned.com/events/pqc-hawk-mythos-ai-attack-2026/

[14] National Institute of Standards and Technology, NIST IR 8547, final, October 27, 2026, and PostQuantum, analysis of the final report. Source for: RSA and related public-key algorithms marked "disallowed after 2035," and the allowance for hybrid modes in FIPS 140 validation. The 41-year figure is the author's calculation from the 1994 publication of Shor's algorithm to 2035. https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf and https://postquantum.com/security-pqc/nist-ir-8547-final/

[15] National Institute of Standards and Technology, announcement of the first three finalized post-quantum encryption standards, August 13, 2024. Source for: FIPS 203, 204, and 205. https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards

[16] R Street Institute, commentary on the certification bottleneck in the post-quantum migration, 2026. Source for: a Cryptographic Module Validation Program backlog of 203 modules, a 348-day average wait, about 35 staff, and 16 post-quantum FIPS 140-3 certificates as of September 2026; and federal buyers' general need for validated modules. Think tank commentary; the figures were not checked against NIST's own listings. The 25-month figure, the November 17, 2027 date (348 days after December 4, 2026), and the mid-October 2026 date (348 days before October 1, 2027) are the author's calculations. https://www.rstreet.org/commentary/the-certification-bottleneck-how-the-u-s-government-is-slowing-its-own-post-quantum-migration/

[17] National Security Agency, Commercial National Security Algorithm Suite 2.0 and its frequently asked questions. Source for: CNSA 2.0 required in new national security system acquisitions from January 1, 2027, and national security systems following NSA's schedule. https://www.nsa.gov/resources/cnsa-suite/ and https://media.defense.gov/2022/Sep/07/2003071836/-1/-1/1/CSI_CNSA_2.0_FAQ_.PDF

[18] Cloudflare, company blog post on its post-quantum program, December 2026. Source for: the target for being fully post-quantum moving from 2029 to 2027. Company-reported. https://blog.cloudflare.com/project-quantum-leap/

[19] Pyramid Systems, analysis of the federal post-quantum migration; Insight Assurance, analysis of the NSA advisory; and a Federal Register search for post-quantum documents from the FAR system, run December 3, 2026. Source for: the Executive Order 14412 actions due about December 19, 2026, including NIST's revised validation processes; the proposed FAR rule not having been published as of December 3; and, from Insight Assurance, CMMC and FedRAMP assessors beginning to map post-quantum cryptography to existing controls. Secondary; check status at publication. https://pyramidsystems.com/insights/blog/post-quantum-cryptography-federal-migration and https://insightassurance.com/insights/blog/nsa-post-quantum-cryptography-advisory-cmmc-fedramp/ and https://www.federalregister.gov/api/v1/documents.json?conditions[term]=post-quantum&conditions[agencies][]=federal-acquisition-regulation-system&order=newest

[20] General Services Administration, sources-sought notice, "Post Quantum Cryptography (PQC) Readiness and Validation Status," posted November 6, 2026, as summarized by EzraTriad and OODA DemandSignal. Source for: the notice's request for vendor information on NIST post-quantum product availability and validation status. Aggregator summaries; the SAM.gov notice was not pulled. https://ezratriad.com/post-quantum-cryptography-procurement/ and https://demandsignal.oodaloop.com/cyber/dj01-new-zero-trust-encryption-va-26-00027030-4925289b

[21] Department of Veterans Affairs, presolicitation notice for the products requirement, PSC 7J20, posted August 12, 2026. Source for: the solicitation date listed as unknown and the notice going inactive October 11, 2026. https://sam.gov/opp/3bdffc8a66bb4610bb039aa86e795b03/view

[22] Department of Veterans Affairs, award notice 36C10B26Q0752, PSC DJ01, September 17, 2026. Source for: the services award to Greenbrier Government Solutions of Oceana, West Virginia, for $10,321,363.88 under a set-aside for service-disabled veteran-owned small businesses. https://sam.gov/opp/a5c68c83d3e04a85a54b3bd5b9ff954c/view

[23] TechFlow, analysis by Ryan Hurst of the NSA advisory, December 2026. Source for: OMB's December 2009 deadline for DNSSEC on federal domains and federal domains still lacking proper signatures nearly 17 years later. https://www.techflowpost.com/en-US/article/35918/ryan-hurst-google-nsa

[24] Microsoft Security Response Center, "Flame malware collision attack explained," June 2012. Source for: the use of an MD5 collision to forge a Microsoft code-signing certificate. The eight-year figure is the author's calculation from the 2004 collisions. https://www.microsoft.com/en-us/msrc/blog/2012/06/flame-malware-collision-attack-explained/

[25] LaMarr Labs, "Lessons from Past Crypto Migrations." Source for: past cryptographic migrations taking 10 to 20 years. https://fieldguide.lamarrlabs.com/Lessons-from-Past-Crypto-Migrations

[26] Forescout Research, report on post-quantum cryptography in healthcare, 2026. Source for: more than 2.5 million devices at more than 50 health delivery organizations; post-quantum support in TLS on 5.6 percent of IoT and medical IoT devices and 0.8 percent of operational technology devices; and regulated medical devices classed as "low" for crypto-agility and unlikely to be fully migrated "this decade" at the current pace. Vendor data. The account of device change control is the author's. https://www.forescout.com/research-labs/pqc-in-healthcare-from-data-risk-to-migration-readiness/

[27] National Security Agency, Cybersecurity Advisory PP-26-4956, "Immediate Actions to Push Toward Post-Quantum," December 2, 2026. Source for: the six actions, including inventory as the first, TLS 1.3 with hybrid key exchange as the second, and triage with plans of action, isolation, and live detection as the last. https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF

[28] Department of War, Chief Information Officer, Post-Quantum Cryptography Strategy, April 2026. Source for: all systems supporting post-quantum cryptography by December 31, 2030 and using it by December 31, 2031, and the statement that "PQC proxy solutions" will be avoided. The reading that cryptography must live in a validated module is the author's. https://dodcio.defense.gov/Portals/0/Documents/Library/DoW-PQC-Strategy.pdf

[29] Department of Health and Human Services, proposed HIPAA Security Rule, January 6, 2025, located through a Federal Register search, and HIPAA Journal, tracker of HIPAA rule changes. Source for: the proposed rule citing federal quantum-readiness guidance in its references without requiring post-quantum cryptography, and no HHS rule requiring it today. https://www.federalregister.gov/api/v1/documents.json?conditions[term]=%22post-quantum%22&conditions[type][]=PRORULE&order=newest and https://www.hipaajournal.com/hipaa-updates-hipaa-changes/

[30] American Hospital Association, republication of the NSA advisory to members, December 3, 2026. Source for: the advisory reaching member hospitals that day. That no statement from VA, DHA, or HHS had been found as of the afternoon of December 3 reflects a search and is not proof that none exists. https://www.aha.org/cybersecurity-government-intelligence-reports/2026-12-03-national-security-agency-cybersecurity-advisory-immediate-actions-push

[31] Government Accountability Office, GAO-27-108740, October 2026. Source for: none of the 24 agencies reviewed having fully addressed key post-quantum migration practices. https://www.gao.gov/assets/gao-27-108740.pdf

[32] Senate Armed Services Committee, report language accompanying the FY2027 National Defense Authorization Act, committee filing version, as cited in Mission Meets Tech, "The Week Everything Broke," November 20, 2026. Source for: the item of special interest directing a briefing on cybersecurity at DHA not later than February 1, 2027, citing the integrity of network-connected medical devices. Committee report language; the status of the bill was not rechecked for this issue. https://www.armed-services.senate.gov/imo/media/doc/fy27_ndaa_report_language_committee_filing_version.pdf

[33] Health-ISAC, MedTech Security Baselines white paper, August 2026. Source for: encryption as one of nine capability domains, the reference to post-quantum cryptography, and the description of the baselines as "a decision support resource, not a certification standard." https://health-isac.org/wp-content/uploads/Health-ISAC_MedTech-Security-Baselines-White-Paper.pdf

[34] Harris Beach Murtha, client analysis of the post-quantum acquisition rule, 2026. Source for: the comment period as contractors' "best opportunity" to shape obligations, transition periods, and flow-downs. https://www.harrisbeachmurtha.com/insights/your-encryption-has-an-expiration-date/

[35] OODA Loop, brief on the NSA advisory, December 2026. Source for: hybrid deployments pairing an established key exchange with ML-KEM so that a weakness in one component alone does not expose the traffic. https://oodaloop.com/briefs/technology/what-to-make-of-the-nsa-advisory/

[36] arXiv 2503.04806, analysis of federal post-quantum migration cost. Source for: an estimate of about $7.1 billion for non-national-security federal systems. One analysis. https://arxiv.org/pdf/2503.04806

Sources verified as of December 3, 2026.
