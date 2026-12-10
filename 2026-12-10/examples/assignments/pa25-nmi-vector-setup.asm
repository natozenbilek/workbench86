; PA25: NMI vector setup
; Points the NMI vector (INT 2, at 0000:0008) at F000:6000, then loops on
; the spot. Only relative jumps, so the code runs at any address.
        ORG     0300H

        ; The vector table is in segment 0000. ES reaches it, so DS stays
        ; as the loader set it.
        MOV     AX,0000H
        MOV     ES,AX
        MOV     WORD PTR ES:[0008H],6000H   ; INT 2 offset (2 x 4 = 0008H)
        MOV     WORD PTR ES:[000AH],0F000H  ; INT 2 segment
HERE:   JMP     HERE                        ; stay here for ever
