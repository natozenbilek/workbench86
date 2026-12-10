; Array sum: adds the ten bytes of ARRAY and stores the total in SUM.
; Memory shows ARRAY as 01 02 ... 0A, and SUM changes when the loop ends.
; With Settings > View > Memory card on the program's data, the card lists both by name.
        INCLUDE PATCALLS.INC
        ORG     USRBSE
        MOV     SI,OFFSET ARRAY ; SI points at the first element
        MOV     CX,10           ; ten elements
        MOV     AL,0            ; the running total
NEXT:   ADD     AL,[SI]         ; add the element SI points at
        INC     SI              ; on to the next one
        LOOP    NEXT            ; CX-1, repeat until CX is 0
        MOV     [SUM],AL        ; 1+2+...+10 = 55 = 37H
        MOV     AH,EXIT
        INT     USER
ARRAY   DB      1,2,3,4,5,6,7,8,9,10
SUM     DB      0
