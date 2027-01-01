// #large in the address selects the large bullseye
const radios = document.querySelectorAll('input[name="size"]');
const isLarge = () => document.querySelector('input[name="size"]:checked').value === 'large';
function applySize() {
    const radius = isLarge() ? 1 : 0.5;
    document.getElementById('bull').setAttribute('r', radius);
    document.getElementById('bull-dot').setAttribute('r', radius / 4);
    document.getElementById('bull-cross').setAttribute('d',
        `M${4.25 - radius} 5.5H${4.25 + radius}M4.25 ${5.5 - radius}V${5.5 + radius}`);
}
if (location.hash === '#large') radios[1].checked = true;
radios.forEach(radio => radio.addEventListener('change', applySize));
applySize();

// The installed iPhone app ignores window.print(), so share a PDF there (the share sheet has Print).
// The PDFs are loaded ahead of time because sharing must start directly from the tap.
const pdfs = {};
if (navigator.standalone && navigator.canShare) {
    for (const [size, name] of [['standard', 'target.pdf'], ['large', 'target-large.pdf']]) {
        fetch(name)
            .then(response => response.ok ? response.blob() : null)
            .then(blob => { if (blob) pdfs[size] = new File([blob], name, { type: 'application/pdf' }); })
            .catch(() => {});
    }
}
// Phones can print this page at the wrong size (an iPhone made 1 inch come out as 1 1/8), but
// print the PDF correctly. So phone browsers open the PDF instead. An iPad can call itself a Mac.
const isPhone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const opensPdf = isPhone && !navigator.standalone;
const printButton = document.getElementById('print-btn');
if (opensPdf) printButton.textContent = 'Open the PDF';
printButton.addEventListener('click', () => {
    if (opensPdf) {
        location.href = isLarge() ? 'target-large.pdf' : 'target.pdf';
        return;
    }
    const pdf = pdfs[isLarge() ? 'large' : 'standard'];
    if (pdf && navigator.canShare({ files: [pdf] })) {
        navigator.share({ files: [pdf] }).catch(() => {});
    } else {
        window.print();
    }
});
