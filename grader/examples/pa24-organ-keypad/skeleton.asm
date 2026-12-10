; PA24: Keys 1 to 8 play C D E F G A B C on the piezo (Port 1, bit 5); key 0 stops.
        INCLUDE PATCALLS.INC
        ORG     0800H

        ; your code here

QUIT:   MOV     AH,EXIT         ; key 0 comes here: the program is over
        INT     28H
