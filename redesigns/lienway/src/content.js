/* All site copy and sample data. Edit here, then run: node redesigns/lienway/src/build.js */

exports.photo = (id, w, h, extra = "") =>
  `https://images.unsplash.com/photo-${id}?w=${w}${h ? `&h=${h}` : ""}&fit=crop&q=75&auto=format${extra}`;

exports.P = {
  hauler: "1668910283129-008e5ae8e2c3",
  pickupNight: "1610641018556-030e920d6999",
  flatbed: "1679678675624-b09782031cd9",
  duskTruck: "1578857371787-189d8b9eda84",
  rows: "1761491713025-a7e66bf9427e",
  grilles: "1791656184137-4a0523f7349f",
  clipboard: "1700727448575-6f1680cd7d75",
  columns: "1618158253462-50411a07e4bb",
  suv: "1746599498532-7017d43306c7",
  ram: "1772817337901-463522cb9b76",
  sedan: "1764090317565-46fe49fe2a31",
  dually: "1758219944336-c164e8d05892",
  onRoad: "1779859447598-a844c0c0a010",
  lot: "1772440223098-cc23f6f01209",
  highway: "1788370538342-b28c755cf61b"
};

/* by: "us" = done by Lienway staff, "partner" = done by a licensed partner, managed by Lienway */
exports.stages = [
  { key: "assign", name: "Assignment received", short: "Assignment", by: "us",
    text: "The lender sends us an account that has reached recovery. We open one record for the vehicle and confirm what the lender has asked for.",
    who: "Lender recovery team, Lienway intake", value: "Everyone starts from the same instructions, so nothing is re-typed later.", log: "Assignment opened" },
  { key: "verify", name: "Account and asset check", short: "Verification", by: "us",
    text: "We check the vehicle identification number, the lien and the account status, and look for anything that should stop the work, such as a bankruptcy filing or active military service.",
    who: "Lienway compliance, lender", value: "Problems surface before an agent is sent, not after.", log: "VIN and holds checked" },
  { key: "locate", name: "Location and skip tracing", short: "Location", by: "us",
    text: "If the vehicle is not where the file says, skip tracing brings together lawful sources to narrow down where it is. License plate reader partners may add sightings.",
    who: "Skip tracing team, plate reader partners", value: "Agents get a short list of places worth visiting.", log: "Location confirmed" },
  { key: "recover", name: "Recovery coordination", short: "Recovery", by: "partner",
    text: "We assign a licensed local agent whose paperwork is current. The agent recovers the vehicle without confrontation, and stops if the person objects.",
    who: "Licensed recovery agent, Lienway dispatch", value: "One contact for the lender, whichever agent does the work.", log: "Vehicle recovered" },
  { key: "transport", name: "Vehicle transport", short: "Transport", by: "partner",
    text: "A carrier moves the vehicle to storage. Photos at pick-up and drop-off show its condition at each handover.",
    who: "Transport carrier, Lienway dispatch", value: "Condition is documented every time the vehicle changes hands.", log: "Delivered to storage" },
  { key: "store", name: "Storage and documents", short: "Storage", by: "partner",
    text: "The vehicle is held in a secure lot. Personal belongings are listed and kept for the owner to collect, keys are handled, and a condition report is written.",
    who: "Storage partner, Lienway documents team", value: "The file is complete before the sale is discussed.", log: "Condition report filed" },
  { key: "sell", name: "Remarketing and sale", short: "Sale", by: "partner",
    text: "Once the lender has released the vehicle and the required notices have been sent, it goes to auction, an online sale or a dealer.",
    who: "Auction or sale partner, lender, Lienway remarketing", value: "The lender sees how and why the sale route was chosen.", log: "Vehicle sold" },
  { key: "close", name: "Reporting and closure", short: "Closure", by: "us",
    text: "We match the sale proceeds and costs to the account, then send the lender the full record: dates, photos, notices, costs and sale price.",
    who: "Lienway settlement, lender accounting", value: "One file to keep, and one file to show an auditor.", log: "File closed" }
];

exports.solutions = [
  { slug: "collateral-recovery", name: "Collateral recovery", frag: "recovery", photo: "pickupNight", alt: "Black pickup truck parked under a floodlight at night",
    line: "Licensed local agents, managed through one contact.",
    title: "Recovery that stays calm, documented and local.",
    intro: "Collateral is the vehicle that secures a loan. When a lender has the right to recover it, we assign a licensed agent near the vehicle and manage the job until it is safely in storage.",
    benefits: ["One assignment covers agent, transport and storage", "Agents stop if a person objects, and report it", "Photos and times are added at every handover"],
    steps: [["You send the assignment", "Account, vehicle, last known address and any special instructions."], ["We check it can go ahead", "VIN, lien, holds and state requirements are reviewed first."], ["A licensed agent takes it", "Chosen by location, license, insurance and vehicle type."], ["The vehicle reaches storage", "With photos, keys noted and belongings listed for the owner."]],
    us: ["Intake and file checks", "Choosing and managing the agent", "Updates and answers for the lender"],
    partner: ["The recovery itself", "Transport to storage", "Secure storage"],
    qa: [["What happens if the vehicle owner objects?", "The agent leaves and records what happened. In the US a recovery must not breach the peace, and the meaning of that differs by state. The lender then decides what to do next, which may include going to court."], ["Can a vehicle be handed back voluntarily?", "Yes. The owner can agree a time and place to return it. We record it as a voluntary surrender and the rest of the process is the same."]] },

  { slug: "repossession-management", name: "Repossession management", frag: "board", photo: "highway", alt: "Highway at night seen from above, with a truck and a car",
    line: "Every open assignment in one list, with a clear next step.",
    title: "Know what every open file is waiting for.",
    intro: "Lenders often work with many recovery agencies at once. We manage those assignments as one queue, so your team sees what is moving, what is stuck and who needs to act.",
    benefits: ["One list instead of a portal for each agency", "Every file shows its next step and who owns it", "Holds and releases take effect in one place"],
    steps: [["Connect your files", "Assignments arrive by upload or through your existing system."], ["Set your rules", "Who can approve what, when to pause, and when to reassign."], ["Work the exceptions", "Your team opens only the files that need a decision."], ["Review the results", "See where time is spent and adjust the rules."]],
    us: ["Managing the assignment queue", "Chasing updates from agencies", "Applying holds and releases"],
    partner: ["Field work at each address", "Agency licensing in each state"],
    qa: [["Do we have to stop using our current agencies?", "No. In this concept a lender can bring agencies they already trust. Those agencies go through the same document checks as everyone else."], ["What is an assignment?", "It is the instruction a lender gives to recover one vehicle. It holds the account reference, the vehicle details, addresses and any limits on what may be done."]] },

  { slug: "skip-tracing", name: "Skip tracing and location", frag: "trace", photo: "onRoad", alt: "Dark pickup truck moving along a highway",
    line: "Narrow the search with lawful sources before anyone drives out.",
    title: "From a whole city to one street.",
    intro: "Skip tracing means finding a person or vehicle that is no longer at the address on file. We combine lawful sources, compare them, and pass on only what an agent needs.",
    benefits: ["Each source is dated and recorded in the file", "Access is limited to people who need it", "Fewer wasted visits to old addresses"],
    steps: [["Review the file", "Check the addresses and contact history the lender already has."], ["Compare sources", "Look for addresses that agree, and discard ones that are out of date."], ["Add sightings", "Plate reader partners may report where a plate was photographed, and when."], ["Hand over", "The agent gets a short, ranked list, not a pile of data."]],
    us: ["Research and comparison", "Deciding what is reliable enough to act on", "Access control and source records"],
    partner: ["License plate reader images", "Field checks by a licensed agent"],
    qa: [["What is license plate recognition?", "Cameras photograph license plates in public places, and software reads the plate. If it matches a vehicle assigned for recovery, the time and place can be reported."], ["Do you track people live?", "No. A sighting says a vehicle was in one place at one time. The map on this page is a drawing with made-up data and shows no real person, vehicle or place."]] },

  { slug: "remarketing", name: "Remarketing and auctions", frag: "sale", photo: "grilles", alt: "Row of dark SUVs lined up on a sale lot",
    line: "Choose the right way to sell, and see the reasons.",
    title: "Sell each vehicle the way that suits it.",
    intro: "Remarketing means preparing and selling a recovered vehicle. We compare the routes to market, prepare the paperwork, and keep the evidence that the sale was handled fairly.",
    benefits: ["Condition reports and photos ready for buyers", "Sale routes compared side by side", "Notices and sale documents kept with the file"],
    steps: [["Inspect", "A condition report, photos, mileage and keys."], ["Release", "The lender confirms that the vehicle can be sold and notices are complete."], ["Offer", "Auction, online or direct to dealers, whichever fits the vehicle."], ["Settle", "Proceeds and costs are matched to the account."]],
    us: ["Comparing sale routes", "Preparing the file for sale", "Matching proceeds to the account"],
    partner: ["Running the auction", "Reconditioning work", "Title and registration filing"],
    qa: [["What does commercially reasonable mean?", "US commercial law says every part of the sale, including the method, time and place, must be commercially reasonable. Keeping records of how the vehicle was advertised and sold helps show that."], ["Can the owner get the vehicle back before it is sold?", "Often, yes. An owner may be able to redeem it by paying what is owed plus costs before the sale. The exact right depends on the contract and state law."]] },

  { slug: "compliance", name: "Compliance and vendor management", frag: "vendor", photo: "clipboard", alt: "Worker in a vehicle workshop filling in a form on a clipboard",
    line: "Out-of-date paperwork stops new work automatically.",
    title: "If the paperwork lapses, the work stops.",
    intro: "A lender can be held responsible for what its vendors do. We check each vendor's documents before the first job and again whenever something is due to expire.",
    benefits: ["Expiry dates are watched, not remembered", "New work pauses as soon as a document lapses", "Every check is dated and easy to export"],
    steps: [["Apply", "The vendor sends licenses, insurance, bond and training records."], ["Check", "Each document is read by a person and matched to the states they work in."], ["Watch", "Reminders go out before anything expires."], ["Review", "Complaints and incidents are logged and followed up."]],
    us: ["Document checks and reminders", "Pausing and restoring vendors", "Complaint and incident records"],
    partner: ["Holding the correct licenses", "Training their own staff", "Reporting incidents quickly"],
    qa: [["Does this make a lender compliant?", "No service can promise that. It gives your compliance team better records and earlier warnings. Legal decisions stay with you and your lawyers."], ["Can a vendor see why they are paused?", "Yes. They see which document is missing and how to send a new one."]] },

  { slug: "financial-institutions", name: "Support for financial institutions", frag: "lenders", photo: "columns", alt: "Tall stone building seen from below against a dark sky",
    line: "Set up around your size, your rules and your team.",
    title: "Built around how your team already works.",
    intro: "A credit union with two recovery staff and a national auto lender need different things. We set up approvals, reports and contacts to match the way you work.",
    benefits: ["Approval steps that match your policy", "Reports in the format your team uses", "A named contact who knows your accounts"],
    steps: [["Talk", "We learn how you handle recovery today."], ["Map", "We agree who approves what, and where files come from."], ["Try", "Start with a small group of accounts."], ["Adjust", "Change the rules before moving the rest."]],
    us: ["Setup and training", "Reporting", "Day-to-day contact"],
    partner: ["Field services in each state", "Specialist title work"],
    qa: [["Is there a minimum number of accounts?", "Not in this concept. The service is described for both small and large lenders."], ["Can different teams see different things?", "Yes. Access is set by role, so a branch sees its own files and an auditor can view without changing anything."]] }
];

exports.industries = [
  { id: "banks", name: "Banks", photo: "columns", need: "Recovery is a small part of the business, but an auditor will look at it closely.",
    help: "Each file keeps its instructions, notices, photos and costs together, so an audit request is a download.", use: ["repossession-management", "compliance"] },
  { id: "credit-unions", name: "Credit unions", photo: "clipboard", need: "The person in the vehicle is a member, and may still bank with you next year.",
    help: "Set a pause before any recovery starts, so your team can speak to the member first.", use: ["collateral-recovery", "financial-institutions"] },
  { id: "auto-finance", name: "Auto finance companies", photo: "lot", need: "Volume is high, and files sit still when nobody notices they are waiting.",
    help: "One queue shows which files need a decision today and which are moving on their own.", use: ["repossession-management", "remarketing"] },
  { id: "captive-finance", name: "Captive finance companies", photo: "grilles", need: "A poor handover reflects on the car brand as well as the lender.",
    help: "Use your own conduct rules for agents, and send suitable vehicles back to your dealers first.", use: ["compliance", "remarketing"] },
  { id: "subprime", name: "Subprime lenders", photo: "onRoad", need: "Addresses go out of date quickly, and each wasted visit costs money.",
    help: "Skip tracing compares sources before an agent is sent, and records why an address was chosen.", use: ["skip-tracing", "collateral-recovery"] },
  { id: "commercial-finance", name: "Commercial finance companies", photo: "duskTruck", need: "Trucks and equipment need different carriers, storage and buyers from passenger cars.",
    help: "Vehicle type is checked at intake, so the right carrier and sale route are lined up early.", use: ["collateral-recovery", "remarketing"] },
  { id: "rental-fleet", name: "Rental and fleet companies", photo: "rows", need: "There may be no loan at all. The vehicle is yours, overdue, and off the road.",
    help: "Use the same process without the loan steps, and return vehicles to the nearest branch.", use: ["skip-tracing", "collateral-recovery"] },
  { id: "recovery-vendors", name: "Recovery vendors and agents", photo: "flatbed", need: "Every client wants the same documents, sent a different way.",
    help: "Send your license, insurance and training records once. See what is due and which jobs are open.", use: ["compliance"], vendor: true }
];

exports.faq = [
  ["What is collateral recovery?", "Collateral is property that secures a loan. With a car loan, it is the car. If the loan is not repaid as agreed, the lender may have the right to take the car back. Collateral recovery is the work of finding, collecting, storing and often selling it."],
  ["How does repossession management work?", "A lender sends each case to one company instead of many. That company checks the file, assigns licensed local agents, follows up, and reports back. Lienway is designed to do this and keep all of it in one record."],
  ["Which financial institutions can use this?", "The concept covers banks, credit unions, auto finance companies, captive finance companies, subprime lenders, commercial finance companies, and rental and fleet operators."],
  ["Do you provide nationwide services?", "Coverage depends on having a licensed partner in each state, and this concept does not claim any. You can select the states you need on the map and include them in an inquiry."],
  ["How does vehicle remarketing work?", "The vehicle is inspected and photographed. The lender releases it for sale once the required notices are complete. It is then sold at auction, online or to a dealer, and the proceeds are applied to the account."],
  ["How are assignments managed?", "Each assignment becomes one record with eight stages. The record shows the current stage, the next step, who is responsible, and every document collected so far."],
  ["How do you approach compliance?", "With checks before work starts, vendor documents that are watched for expiry, and a dated history of each file. This supports a lender's own compliance work. It does not replace legal advice."],
  ["How can a lender request a consultation?", "Use the form at the bottom of this page. Choose the type of lender you are, the states you work in and what you need help with."],
  ["What happens if the vehicle owner objects?", "The agent leaves and records what happened. In the US a recovery must not breach the peace, and the meaning of that differs by state. The lender then decides what to do next."],
  ["Do you work with independent recovery vendors?", "Yes, the model depends on them. Agents, carriers and storage lots are independent businesses that hold their own licenses."]
];

/* Tile-grid positions: [code, name, column, row] */
exports.states = `AK Alaska 1 1|ME Maine 11 1|VT Vermont 10 2|NH New_Hampshire 11 2|WA Washington 1 3|ID Idaho 2 3|MT Montana 3 3|ND North_Dakota 4 3|MN Minnesota 5 3|IL Illinois 6 3|WI Wisconsin 7 3|MI Michigan 8 3|NY New_York 9 3|RI Rhode_Island 10 3|MA Massachusetts 11 3|OR Oregon 1 4|NV Nevada 2 4|WY Wyoming 3 4|SD South_Dakota 4 4|IA Iowa 5 4|IN Indiana 6 4|OH Ohio 7 4|PA Pennsylvania 8 4|NJ New_Jersey 9 4|CT Connecticut 10 4|CA California 1 5|UT Utah 2 5|CO Colorado 3 5|NE Nebraska 4 5|MO Missouri 5 5|KY Kentucky 6 5|WV West_Virginia 7 5|VA Virginia 8 5|MD Maryland 9 5|DE Delaware 10 5|AZ Arizona 2 6|NM New_Mexico 3 6|KS Kansas 4 6|AR Arkansas 5 6|TN Tennessee 6 6|NC North_Carolina 7 6|SC South_Carolina 8 6|DC Washington_DC 9 6|OK Oklahoma 4 7|LA Louisiana 5 7|MS Mississippi 6 7|AL Alabama 7 7|GA Georgia 8 7|HI Hawaii 1 8|TX Texas 4 8|FL Florida 9 8`
  .split("|").map(s => { const [c, n, x, y] = s.split(" "); return [c, n.replace(/_/g, " "), +x, +y]; });
