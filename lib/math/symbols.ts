export const COMMAND_NAMES = `alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho varrho sigma varsigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega
times cdot div pm mp ast star circ bullet oplus ominus otimes oslash odot cup cap setminus wedge vee land lor lnot neg sqcup sqcap uplus
leq geq neq approx equiv sim simeq cong propto ll gg subset supset subseteq supseteq subsetneq supsetneq in notin ni perp parallel mid nmid vdash models prec succ preceq succeq
to gets leftarrow rightarrow leftrightarrow Leftarrow Rightarrow Leftrightarrow mapsto longmapsto longrightarrow longleftarrow Longrightarrow Longleftarrow hookrightarrow twoheadrightarrow rightsquigarrow uparrow downarrow nearrow searrow rightleftharpoons iff implies impliedby
sum prod int iint iiint oint bigcup bigcap bigoplus bigotimes bigvee bigwedge coprod lim limsup liminf sup inf max min arg argmax argmin det dim ker gcd deg exp log ln lg sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh Pr hom
infty partial nabla forall exists nexists emptyset varnothing hbar ell Re Im aleph beth angle triangle square dots cdots ldots vdots ddots prime backslash lbrace rbrace langle rangle lceil rceil lfloor rfloor lvert rvert lVert rVert
frac dfrac tfrac cfrac sqrt binom dbinom tbinom overline underline overbrace underbrace hat widehat tilde widetilde bar vec dot ddot check breve acute grave mathring overset underset stackrel xrightarrow xleftarrow boxed cancel bcancel xcancel sout phantom vphantom hphantom smash
mathbb mathcal mathfrak mathscr mathbf mathit mathrm mathsf mathtt boldsymbol bm text textbf textit textrm operatorname color textcolor colorbox left right big Big bigg Bigg middle begin end tag nonumber notag label ref eqref autoref cref cite displaystyle textstyle scriptstyle limits nolimits quad qquad hspace kern not pmod bmod mod pod substack atop choose over htmlId href`
  .split(/\s+/);
export const ENVIRONMENTS = 'equation equation* align align* alignat alignat* aligned alignedat gather gather* gathered split multline flalign cases dcases rcases matrix pmatrix bmatrix Bmatrix vmatrix Vmatrix smallmatrix array subarray CD'.split(' ');

export interface Tpl { label: string; snippet: string }
const names = (s: string): Tpl[] => s.split(' ').map((n) => ({ label: '\\' + n, snippet: '\\' + n + ' ' }));
const ch = (s: string): Tpl[] => s.split(' ').map((n) => ({ label: n, snippet: n }));
export const PALETTE: { name: string; items: Tpl[] }[] = [
  { name: 'Greek', items: names('alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega') },
  { name: 'Operators', items: [...names('times cdot div pm mp ast star circ oplus otimes cup cap setminus wedge vee neg'), ...ch('+ - = < >')] },
  { name: 'Relations', items: names('leq geq neq approx equiv sim simeq cong propto ll gg subset supset subseteq supseteq in notin ni perp parallel mid vdash models') },
  { name: 'Arrows', items: names('to leftarrow leftrightarrow Rightarrow Leftarrow Leftrightarrow mapsto longrightarrow hookrightarrow twoheadrightarrow rightsquigarrow iff implies') },
  { name: 'Logic & sets', items: [...names('forall exists nexists emptyset varnothing infty aleph land lor lnot'), { label: '\\mathbb{R}', snippet: '\\mathbb{R}' }, { label: '\\mathbb{N}', snippet: '\\mathbb{N}' }, { label: '\\mathbb{Z}', snippet: '\\mathbb{Z}' }, { label: '\\mathbb{Q}', snippet: '\\mathbb{Q}' }, { label: '\\mathbb{C}', snippet: '\\mathbb{C}' }, { label: '\\{ x \\mid p \\}', snippet: '\\{ ${1:x} \\mid ${2:p(x)} \\}' }] },
  { name: 'Calculus', items: [{ label: '\\int', snippet: '\\int_{${1:a}}^{${2:b}} ${3:f(x)}\\,\\mathrm{d}${4:x}' }, { label: '\\sum', snippet: '\\sum_{${1:i=1}}^{${2:n}} ${3}' }, { label: '\\prod', snippet: '\\prod_{${1:i=1}}^{${2:n}} ${3}' }, { label: '\\lim', snippet: '\\lim_{${1:x\\to\\infty}} ${2}' }, { label: '\\frac{dy}{dx}', snippet: '\\frac{\\mathrm{d}${1:y}}{\\mathrm{d}${2:x}}' }, { label: '\\partial', snippet: '\\frac{\\partial ${1:f}}{\\partial ${2:x}}' }, ...names('nabla partial oint iint')] },
  { name: 'Structures', items: [{ label: '\\frac{a}{b}', snippet: '\\frac{${1:a}}{${2:b}}' }, { label: '\\sqrt{x}', snippet: '\\sqrt{${1:x}}' }, { label: '\\sqrt[n]{x}', snippet: '\\sqrt[${1:n}]{${2:x}}' }, { label: '\\binom{n}{k}', snippet: '\\binom{${1:n}}{${2:k}}' }, { label: 'x^{n}', snippet: '${1:x}^{${2:n}}' }, { label: 'x_{i}', snippet: '${1:x}_{${2:i}}' }, { label: '\\left( \\right)', snippet: '\\left( ${1} \\right)' }, { label: '\\overline{x}', snippet: '\\overline{${1:x}}' }, { label: '\\hat{x}', snippet: '\\hat{${1:x}}' }, { label: '\\vec{v}', snippet: '\\vec{${1:v}}' }, { label: '\\underbrace', snippet: '\\underbrace{${1}}_{${2}}' }, { label: '\\xrightarrow', snippet: '\\xrightarrow{${1:f}}' }, { label: '\\boxed', snippet: '\\boxed{${1}}' }, { label: '\\text{}', snippet: '\\text{${1}}' }] },
  { name: 'Environments', items: [
    { label: 'pmatrix', snippet: '\\begin{pmatrix}\n  ${1:a} & ${2:b} \\\\\n  ${3:c} & ${4:d}\n\\end{pmatrix}' },
    { label: 'bmatrix', snippet: '\\begin{bmatrix}\n  ${1:a} & ${2:b} \\\\\n  ${3:c} & ${4:d}\n\\end{bmatrix}' },
    { label: 'vmatrix', snippet: '\\begin{vmatrix}\n  ${1:a} & ${2:b} \\\\\n  ${3:c} & ${4:d}\n\\end{vmatrix}' },
    { label: 'cases', snippet: 'f(x) = \\begin{cases}\n  ${1:x} & \\text{if } ${2:x > 0} \\\\\n  ${3:0} & \\text{otherwise}\n\\end{cases}' },
    { label: 'aligned', snippet: '\\begin{aligned}\n  ${1:a} &= ${2:b} \\\\\n  &= ${3:c}\n\\end{aligned}' },
    { label: 'array', snippet: '\\begin{array}{c|c}\n  ${1:a} & ${2:b} \\\\ \\hline\n  ${3:c} & ${4:d}\n\\end{array}' },
    { label: 'align (numbered)', snippet: '\\begin{align}\n  ${1:a} &= ${2:b} \\label{eq:${3:first}} \\\\\n  &= ${4:c}\n\\end{align}' },
    { label: 'gather', snippet: '\\begin{gather}\n  ${1:a} = ${2:b} \\\\\n  ${3:c} = ${4:d}\n\\end{gather}' },
    { label: 'split', snippet: '\\begin{equation}\n\\begin{split}\n  ${1:a} &= ${2:b} \\\\\n  &= ${3:c}\n\\end{split}\n\\end{equation}' },
    { label: 'CD', snippet: '\\begin{CD}\n  ${1:A} @>${2:f}>> ${3:B} \\\\\n  @V${4:g}VV @VV${5:h}V \\\\\n  ${6:C} @>>${7:k}> ${8:D}\n\\end{CD}' },
  ] },
];
export interface CdTemplate { name: string; source: string }
export const CD_TEMPLATES: CdTemplate[] = [
  { name: 'Commutative square', source: 'A @>f>> B \\\\\n@VgVV @VVhV \\\\\nC @>>k> D' },
  { name: 'Short exact sequence', source: '0 @>>> A @>i>> B @>p>> C @>>> 0' },
  { name: 'Pullback square', source: 'P @>>> B \\\\\n@VVV @VVgV \\\\\nA @>>f> C' },
  { name: 'Snake lemma (rows)', source: 'A @>>> B @>>> C @>>> 0 \\\\\n@VaVV @VbVV @VVcV \\\\\n0 @>>> A\' @>>> B\' @>>> C\'' },
  { name: 'Adjunction', source: 'C @>F>> D \\\\\n@A{G}AA @. \\\\\nD @= D' },
];
