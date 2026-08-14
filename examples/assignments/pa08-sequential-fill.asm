; PA08: Sequential fill
; Fills 1500H..15FFH with 00H, 01H, ..., FFH: every byte gets the low
; byte of its own address.
        ORG     0500H

        MOV     BX,1500H        ; BX = address, so BL = its low byte
NEXT:   MOV     [BX],BL         ; 15xxH gets xxH
        INC     BL              ; next address (BH stays 15H)
        JNZ     NEXT            ; after the 256th byte BL wraps from
                                ; FFH to 00H: ZF is set, the loop ends

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
