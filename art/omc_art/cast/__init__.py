"""Every case's cast, drawn with the character kit in base.py."""
from . import case001, case002, case003, case004, harbor

CASTS = {
    "c001": case001.CAST,
    "c002": case002.CAST,
    "c003": case003.CAST,
    "c004": case004.CAST,
    "harbor": harbor.HARBOR_CAST,
}
