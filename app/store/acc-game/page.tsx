"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Flame, Gamepad2, Swords } from "lucide-react";
import { fetchCmsSettings, type CmsGameType } from "@/app/lib/cms";
import { t, tf, useLang } from "@/app/components/language";

type Category={id:string;slug:string;title:string;description:string;cover_image_url:string|null;game:"free_fire"|"lien_quan"};
type Offer={id:string;slug:string;title:string;description:string;banner_image_url:string|null;price_vnd:number;stock_count:number|null};

// Loại game THẬT — chỉ 2 giá trị mà API /api/external-accounts/categories
// trả về (cột game của bảng external_game_account_categories, xem type
// Category ở trên): free_fire (Free Fire) và lien_quan (Liên Quân). Loại
// nào chưa có danh mục trong dữ liệu thì không hiện trong bộ chọn.
const GAME_LABELS: Record<string, string> = { free_fire: "Free Fire", lien_quan: "Liên Quân" };
const gameLabel = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.label || GAME_LABELS[game] || game;
const GAME_ICONS: Record<string, typeof Gamepad2> = { free_fire: Flame, lien_quan: Swords };
// Logo mặc định theo game (file local trong public/game-logos/): chỉ dùng
// khi admin chưa dán logoUrl trong CMS — CMS vẫn ưu tiên cao nhất.
// Icon ứng dụng thật của 2 game (ảnh App Store chính thức, 128px):
// Free Fire = icon hiện tại trên App Store (bản collab Naruto, Garena đổi
// theo sự kiện); Liên Quân = icon Garena Liên Quân Mobile VN. Nhúng base64
// trong code vì tool GitHub của Muse không đẩy được file nhị phân. Khi nào
// file public/game-logos/free-fire-icon.jpg + lien-quan-icon.jpg lên repo
// thì đổi fallback về đường dẫn file. CMS logoUrl vẫn ưu tiên cao nhất.
const FF_ICON_DATA_URI = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/4QB6RXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAABJKGAAcAAAAiAAAAUKABAAMAAAABAAEAAKACAAQAAAABAAAAgKADAAQAAAABAAAAgAAAAABBU0NJSQAAAFhNTDRTSkNQSTM3S0hQS09NSDI0R0VUS0VF/+0AOFBob3Rvc2hvcCAzLjAAOEJJTQQEAAAAAAAAOEJJTQQlAAAAAAAQ1B2M2Y8AsgTpgAmY7PhCfv/AABEIAIAAgAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2wBDAAICAgICAgMCAgMEAwMDBAUEBAQEBQcFBQUFBQcIBwcHBwcHCAgICAgICAgKCgoKCgoLCwsLCw0NDQ0NDQ0NDQ3/2wBDAQICAgMDAwYDAwYNCQcJDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ3/3QAEAAj/2gAMAwEAAhEDEQA/APxHr6P+DH7NPjP4uImtyN/YvhwybP7QmQs9wQcMttHkeZjoXJCA9yeKk/Zl+Ctt8XPGM1z4jfyPC+gIt1qTsxQXDE5jtlbsZMEucghAcckV+kfijxl5diul+GIl07TrNBDbpCoj2xoNqhVHCqB0A6V9fw/kuHqQ+uY+/J9mK0cvn0ivxPmM6zirCf1TBW5+re0fl36nnOnfAb9nH4WJE/iW0i1KdCA0uqu15K7Dri3TEY/7449a9qt/Ev7OlxHYL4Dj0bRr63iMTq1gthM7nOPLPlLnIJGcjI4NfFV94h0Ky11pvF1pLqFnIuwssrq0DE/6zarASAd1PXtz19P8cab8N9I8NQa5pImt7S6jVIrqwD3f2eSZQyPMizxIwbB8sshHBBw2RXh574m0skzbD4OngWoydouMU0320abfyv2T0vtgOBpZlgqlavim5Le72+TVrfP7j6TnVZfmjYMp6FTkH8RSxWvmAHFfEHw6+LeqaPdR2WouBal9okAPlYP8UkQOBx/EmNvoa+/dC+zanbQ3lqd0cqgkZBKtgEjI4I5BUjgqQa/b8m4xo45eykuWounf0/yPh6nCFfAVlUT5qb0v29f8xLLSTJg4r6q+B/wqsNbhudY1jJgikRUjHG6QENz7Bf5+1eR6Xpq7Rla7yw1/W9EmtJdPuHiWCdXWNSQpLYU5AODkcH2r8D+kFis0zDL4YHCUufDx561bWy5aSTjHXdttyUerh5H9AeH+R06EZV4T5KsrRg/OW78tFa/RSZk/HPw7qepfEqS7mhZbaUxLG5+7siG3A/EYArI/aH+Lfi74W/CK8034TyLba3ZRQy32obBIbWDPzrEpBHmBeWYg7R056fXvxN8J6x4r0WG50WISzstvIIgwQhhuYsrHHI3D8qraN8F9APgS68L+I41u7rVB5l3OfmZZcHbtJ6hMkHPDZOetfyLUrZnWzOEnFSjTikm1ZOCk5cvrJt3fTdn6DTx+VxyqFOu7O7vFO7UmlHnflFJWXVpLY/Ir9k79q/8Aag8W/FXTPAKaoPFNvqsrNdHU4932ODq84dACApxgHgkgVX8MeKfE/gv9pG68TeD7fUPEz6JrWpSfZdPkku3udO86T7QokjV9ySKxctgruIY8819CP8HtR+D97c/CH4d6auga34/1U2l14rllHlW2jyAkpbE4ZNw3JgHIzsHzPkfdB1L4O/sqfDjT9L1O/t9E0jTIfKWWcr9pupCcvI2MM7yOSxxxngDAAr9Gy3PsDGFTF0qaSn7ns+qte7kle0m3ZJbpJ9T5XM8BXpShhn77a5uZL4k9rPdpLq9U732R89aF8Sv2dv2jPG6eCZPAcFtfXVre6rr9xrui2ZuPKtFjBQ3L+a4Zi/LcMEUgYOMZnib9gr9l74xwXTw+BP8AhCHeBJrPUdAuXtJisufLaS1Kta/Mo3bShYDqRkE/QPgP4mfCn9oyOXX/AAVpceuw6dJ5L3lwVtzHJ1CvGSJmQkZPykEete/aRpk1halbqY3V3M3m3M23aHkIA+RcnaigBUXsoGcnJPlRzOvDEueDcqcFpa73Xqlazvor9bvo+XF0KUKKp1lefy663um73VtXaytZPVr+Xr9qv9g74n/s0LJ4ot5f+Eq8DmQKNatYjHLZlzhFvoMt5WSQBIpaNjxlSQtfDFf2pXmp+HfEcl54Sa2TW4ZY2t9SgMay2iwyqQ0c7P8Au23KSNg3MfTHI/mW/by/ZTX9mj4nRXPhaOQ+BvFXm3OjFiXNnLGQZ7F3OSfK3BoiTlo2GclWNfpXCnFscwf1as05rZrZ23Xa68vwPnMdgJ0NWrevn/mf/9Dl/wBmTwBp+k/AnRra7iIm17dq9yykqzNOf3WSOoWJU46V6jdfBrVvEmLTw3cRtK7bSlzldgPVtyg5A+gNdf4T0Gbw14T0LQZ4/Kl03TLO1kTg7XhhRGGRweQeRXsXgiC8F4b+ydFe3KFkdsGQE9B6niv3TF4CjSy2MbJOMUr/AC/zPwvCZlXnj6k295N2+Z5G37Hvw/0PRV8UalPL4qv4m/0iOeMxWsTDrthDfOoJHLk59BWVD4f0bTENrp2nWtpEucRwwJGoJ6nCgCv0De407WYZNHsAsa3dsxYqBjewzjHrjqPyr5r8b/DmbRPLnt5RcwTM3KjuP4Sf5/lXjcMZnh6PNSrRSk3ppq/V2OzOoYiu1LnbS89Pkj5y1DwNoHiuzlt9W02Ga3iUsjhAkkf+0rrgr147Vc+G/hXVvCTy6MZhe6QoBs5pPlnjAP8Aq2XoQM/K31GMYx67aRvocMTPHHJNdo5mjddwVCfkXnvxk/hUlpaxtcMbdGWMnKhuSB6Gvbx+Fw+IqLEyjaUXdSWjfk+6/Q7+GsdiaTeFi7welnql5rszqLGLCAituxtxcajBE3TcDn8QP61XtbcQwF5PlVRkmu4+HWiXfiDV2vHiKW8U8ceMcAL8x/Hg5r+cPG/iuhl+WVMrpycsRi1yRintD7Un2Vm1fdt9lp/UvCWGl9X+t1FanS1b8+i9f09dfrpcRxIi87VAH4Cm7jStjikAr8MS6Hyz1OZ8WeEfD/jbSX0bxDbC4gblG6SRP2eNuqsPyPevy1/as/Y68YeJr2z8VzeMn1KOzRbOyTUpGZhGM4QJyd+OrrnIAyBiv1g1TU7HRNNuNX1OQQ21qhkkY+g7D1JPAHrXydZW3iL43eMGvZ99rpFowXP8MEJPCr2Mzj8up4AFfN5zmDwVenPAL/apaRt26uXSy13+TWp9twtQnWo1PrrX1SGsubv0UdmpPTZ9rp6Hi37C/wAIvFPwji8S+LPFUqW2lyollFDEwkN1cBgSy4/ugAc85POMGvtq91jX/Fk9poOnA2cV0rXF5ImQYbbICpvP3mIyWxgEkL0DVt6/pOl6XpmlafYRFY7NwlrZIQEc5AyxIycsVUtn+Mk5zXSaVYHTDML+5iuNSvGM0zINnyL8qKiElvLQcZ9ST3qMRDH4zFPD15WjZObjpdvdd1e1rdrt6tHFiMdhv98pw11UE+iWifZ23bfWyWiZY07TbDRrNNP02IQwR9h1Zj1Zj3Y9ya+Jf+CiXw3tfiP+yp4tmMIkv/CixeI7F8ZZGsm/fgH0a2eUH8K+45DjgdTXz/8AtNeMPB/hD4JeLYfGN0sSa7o+oaRZ2ww011c3lu8SRxpkZwWBY8BV5JFfaZOnRxNL2C2asl+R8pXcqvM5O7Z//9H6xubceIbJtWt1zdxn/S4h3/6aKOuD3HY+1b3hS1TTIZ9TuIyyqyRQsQdvmHn26KD/AFrhrDUrvQdQW8tTgjKsvZlPUGu51DVrXUNHhurXCCBEDW6nL73JGFHQkn26d6/c8558PRcX/C79l2/RH8/ZLXWIqRt/E29fP/MwfH3iHxfpsdtL4Ut2ETXMUN3MJI43WOXAEkfmIwLKTwoyzsNuORXvXhnT/wDhIvC1tomvmWC5iQspZx5yvzxIBkFsYLAcZzivnXUodT12awsRizntpknNzbuWkt4k5/5aKU8yQ/KBtIAyewr07+2ryzb7erEGEFjtGSceg7k9q/McuWLqutisTenGLduaytbWV7Nr3dr+TufeZlHDpUsLhbSk9+XW99Fb13t6fPA1jQ7z7deWOrzQC7sfmEjER+dDjseASOvPb6VLo+isMFkP4jBrsde8C6rrGl23ibxlepZ3SPH5dpsMmyPOUiKqQZZ3Y884HQcZNWZ4L7R7WbVNRmeS6mYxwWzbQFkboG2gAkDlscAA4z1r4ql40xrVsRTnhpRw9KPM6miSik25SV043t7kEnOTvdRs0v1XIvDCFBUavt4yqybTir6PTROzUrfaldRWlr3TdbStBn17U5LK2O2206Nri8fGcFFyF+vT8fpX0n4I0iLRfDVrbCIRyuPNl4wWd+cn8OKxfBHhJtD8I/ZZQTd6kyy3LH72HIJB/wCA5J9zXozEDgdBwBX84VMVic3zapn+PuqlRaJ/Yi37sF/hilfvKUn1Pu86zCmqP9m4V/uoPf8AmaWsn6tu3ZJCfSkHP9TTGKqjSSMFVQSzE4AA6knsK+fvE3jTW/iDq7fD/wCHLGOFh/xMtXIPlwQE4JXpndyFHBc9MKCa2xuPp4ZK+snoordv+t3sjystyyrjJPlfLCOspPaK7v8ARbt7GV4z1DVPi54sTwJ4Ul26RpjrLqd8BmJWzj/gTcERr3OWPyjNfQ+gaDpnhvS4NH0iLybaEYHdnY9Xc/xM3c/0rO8JeEtG8FaJFoWhxFYkO+WV+ZbiU/ellb+J2/IDAAAAFdUp6CufL8udOcsVX1qy3fZdIryX47s683zaNanHB4RctCGy6yfWUvN/gtF1vwmpzxQ6tc+InUTppjpbCN3CKpjjZy2T28yQZxk/IMA4q/4WgvntrjXNWA+3apIJD8pUpAgCxRgHJCjlgPViTyTWN4a0aDU7i78Q6jmZZb2d7WFifKASRl8wr0ZiRxnIAGRzXVa9r+keG9GvvEev3SWWm6bBJc3VxKcLHFGMsT68dB1J4HNY5Thq05vET0Um2o+b0TfnayS1sn5mGPrQhH6tDVpJN+n2V89W9LtffwHxe+Lfhb4L+Dbjxl4qdnAbybKziI8+8uWBKxR56dMsx4RQSewP5WeDvA/xX/bg+I03jLxjcyab4WsZDDJcRg/Z7SHO4WdijcPKRje5zg/M+TtU+cfFP4z6d+0J8Z7DU/H99daH4Htrj7LbRQIZpbaxBy7BBkfaJ8DewB25AAIQA/rv8EPiV8F/FOm3XgX4OzxJY+FFigW1jjMQMDqCJ4w3zSIzkq8h+YyAluoJ/UPYVMow3PCDdWS1lbSK2sntf+trHlcrS5j/0vpqe281SCPmFZEbTWk37vIYZIIxkevPbiu7vLWMSsY23AHhsYz+HaubvbZZVZhw6cEV/RdWopwdPT3tr6q9r7fifzPQouFRVI303tvbrr+BvaRepc+ZczPmaZkD5Iz8qhRngccdfXr1rvtBgju9d0qzlGVmvIsj18vMuPx2V4bb+dbTBkyCPyr2TwBqIfxfoscsbHEoZSASA5SRTk9hyMZr8x8TpUssyGvPmUYyXLd95aW9Xey7yaXU/SPD6lVzDOKXu3cXzaf3dfwtd9kmz2C/u5fEHiCRtubbTnaC2B/ikHEsv1zlB6AH1pnhjTYfGnis3DMr6doh2FVIO+YnnI9yMfQe9cTrutS6R4VM1tIsd9qW5ElJ/wBXuy0smO+1c49yK53wUNJmEM/w1nuNL8X2aMz2t3J5kGrIuWdQckByP4TjPbn5h/I/GeOoOjhuHMM7xSjVrP8AnlK0ow8+krfyqCuf15kGQV/qdfMZPklrCDtdQS0cpa3inqnJJ2blJpLU+3nOKrO8caNLMwSNAWZjwAB1JrlvA/jCx8c+H4tZtV8mZWMF3bN9+3uU++jd/cE9QR3rqplgaJvtO3yk+d933QF5yfYYzXlXuuaJ+fV8POhWlQrK0ouzR88fFvxDqDaA9xcO1jp8z+XZ2v3Z74jrJIOqxDjavViQTxXefCLQxovgaykliVLvUQbu5YdWL/cBPoqYA/8ArmvmPxh4uj+LPxE1PTtJJa28Nx2cWO2byVlX/gTYLewx6V9xwQJa28VpEMJAixqPZQAP5V8nktOVfNK2LndpJKLfVPW67LTS3T5n2ef2weUUMDopSblJLpZKyfd63d+vkklMAxOBWHpetHWL6c6eEfTrYGM3HXzrjIyI8cbEXq38RIxwMmXXbqG30i4EzOv2hXhXZ9/lGJx6HapOe1T6Rp8elaXbWEKLGIowCqjA3Hlv1r6iVSUsQqcXold/PZfg2/kfFxUVTcnu9F+r/JFyOKOCNLa3QIiAKqr0AHQCvyj/AGwPjLrfxY8Xwfs7/CmOTUoYbtU1I2vP26/i+YQBs48m2wWkYnbvBJICZPu/7Vf7Sk3hKKT4T/DCX7V4w1LFtdXNv8zaas2FCJjrdSA4Uf8ALMHcfm2ivB/2VvgZFq6x22r70fXbL+09amjcrMuitM0VtYpIDuT+0ZY5JZ2UgmCNUBxIc/ZZPhIYSn9fxC2+Ffr/AJf8MEaT5faS2OW8M+B/ix4E+H+o6d4a8SeCPHOj6Kr3mv8AhC3W31FljP8ArpJD5SySMgGGkjl3IANpOAK9Z/ZO+HPhGb4yP478ITXthpT+Hk1Sz07ztxikvJpLS4tJ5CMzRQSwsY84LDYzcjn1v4r6F8PPhn42sdd8I6RZaP8A8I94U1uXV4rCFYUlt72JbTT4JFQANJNcsfLyNxCsegr5c8MW3iDwRoptpfEn/CLaVFpcGlahPbEC/uZUllubiGB+sSrNO0TuvJKYHGaeaZ/Ro4KeIry5VLy1d76WW70TXWz+Z6mVZRXx79lhleT/AKf9eZ//0/tjUNOuVuo44Ymd5cKqKMlmPQAe+D+APpVC70n7NdT2jMskkMhR2Tld4A3AHvtORn2r3yzuHsNI1dIlYXd3cJaIcYCQ+Wzb0J/vDfg9jivN30C30WMSvlLcEAEgk/Me4GT9a+oyninG43NsRjsZKNLBYb2kFfRymnBucm9FGMbpPTSTfp8BW4ZoUMHTwmFhKeJrOEnbVKNpe6ra3bautdunXjYPDwuGBC816t4DsP7D1myu3H7mZvs0h9puEP8A32F/Osgql3Da2WksfN1O4FrDMVITGcOyN0JXp6gnpXpGn+Ddd0q0ZLqVEs9P1JRGQMtNbxyq+45+6iAH34/P858SvFvKcVRxGTUL1Vyc3PC0oqaknGL+7mk76JWV20j9N4O4Cll/JjsU1Tm21yvRuLTTf42S73eiR4F4vtLi8gvFH3NFiQMoPKpcXUi7sfVUBryJ9fm0CeLUtPlMV1aus0Tjqrocg/mK97l1cL4tl1nSdMl16zvbJrXUdPCspuIJPnk8sYySjDKkc5/OuTtb/wCFi64svgbwh4l8Xa0GDW+mXkYSytpR0MzgchD/AHyV9T3r+ZMipRxjlUhVU+V8vMne/KlGOu1uVJLyP6llniy7C+xq0m01eytZX+JSu1bW7u9Gn3TPU9B1pvC/7Qdpp0ZEFp8QNEh1Kez6CG/EbyZx2JMb5/3/AGr0T41eLJdI0i38J6Rul1bX38mOKMZfyejcD+8cL9M180fEz4HeNda05/HOsa3PN8UbydLuw03SxmCCGDG2GNlG5DEBkS7gm75fmJLHmPD37QkOr+FdSvXtLm9+NV3KnhzT7CWLa0c0gMazxJgCMR4Z5c4KyDBwpyPq8fldfHUHhsDLVu03/Knu/mtPLc/JY1cNHE0sxre/yRSt/NKOkXd/ZXWXXl8zqv2W/Chm8UeOtUZxcW58RQW4nXlJDpUchkwe4Ekq199Hk5ryn4LfDJPhP8O9J8IPKtzeW8TSXtwvSW7uGMs7AnkjcdoJ5KqKzvix8evh98H7fyvEF39q1eRN9vpNoQ91ID0ZxnESH+8+M9g3Suing4qq6eHV0rJekUor8r/M+czDG1MdiHPdtv72zu/GVreSWNld2pXZaXatcgnafIlUxOR6kb849M96+V/2lfj38RvhxoNn4d0XSH07VNThdH1tgskKtHw/2RAzHfght0n3c8KSMj4r+K37TXxD+I9yRNcnTNKilWSDTLFykYKMGUyvw0zggHn5Qeiivrb9pTxf4L8Z/Bzwnq1xqFtZ3Ws28d9bXNwWaeGCWILOYreP55ZXz5ajhRyWZQM1Esvr4LM6NXl5lV0cemnX5J39E9z0YYJU4U6eKSer23Wl0vO7ufnZ8MrO6134lafbLK82p6gb427yPukmv5LWcw7mY5LvPtwScliO9fZ/gf4k6ZpkGmeJPCHjzT/CmpPoGm6Br2g6rpVxfXcdzpKGFJLWKPbvcgnCk4yfm9B8j6RdvYSeT4AsptObOG1i4bdqrg9fLZPktFP92H58cGVhxXtuka98S/FN7/Zy6pNd3JAS7vhFFHMgPaW6jjEzsf7u9nbuB1H1ef5thcNG9R6vRLdt9rWd76W7HtZfw1i8xfMlywW7eiS+5nQeN/GU5kaC1W7ubyS8W9C6liTUL3UtuyK+1FIgVj8heLOxjB8v7zD+9zui/D13jh1LxRczTTqOEdh5gHcZGVhz3Cbn9WBr1zRfh9Y+FoHnBE18wy8k7BZG39doydinuAST/EzVyPinUZYYS8DhtvDKuBt+nPP4dK+p4S8IMdxHWhis+bpUfs018b/xP7F+y962nutHZj+L8s4dw8qGXNSqdZ/5I//U/VW0e3iZLW5BJmkUj0HlrJwfQnfx64rNmmfxELrTvB9sL+7s5InMvmRpAjo6uAWLZIIGOBXbavp+n6E17f6nPFDbllkDSsFJVEU/Lk5OCDgDnNcl4M0m3uvFUWu6Ncvb6dqELyCO3kDOShDYk258qNychTk5yAQDgfnviZxFWweFeFwU4p4mclOP2+WUVBtJprorya6pK71PpuFcoopPGYiLvSiuVu/K5J81nazva9kn0u+x7HZ6XZ21ift8MQH2iW+IcBlhkdi+QcYG31HpXKeNfFVpD4elJbyIrpHjDzgo0iMCp8tMhjkE8kAAcmtye/1W7WSCOGISTyMlnGxJXy14M854+QHkKPvcDPOR8622mWmq/EfU9O8SD+20v7KQ6aNSbbBe5TagKgEJC8iyBQoxjBweM/hGb1JKjDDYZWVRqF3pa/V/LpputUfT5LhIVqs8TiHf2ac7LW9ui6fPXZ6Ppk+H9PvPEeovq/gC8iM2inzDagsxyrEEByAjZKldqsSCOa+qvDmvzavaAX1u1peKoaSPB8twf4426Mp/MHg184/CvTPjjp0smq/Em+07wN4c0pYfK0a0i0/7E/zOZx5i7mihxt2SNKJCxJYdj9AaL4i8Ha7cyjwrrmnX05JklisbuG5BPdmjjdsH1YYJ7k16WU8LQyeTWFqOSfxdU33W1n6aGWf568xfLUgvd+FrdLs31/rU6pUjR3kjQK8mN7AfM2OmT1OK+QP2jvgTBrJPxm8AahD4X8b+HsXv255Ut7a8WEdJ3bCLJt+VZG+VgdkmVIK+4/Ff4u+D/g54ak8R+K7jDvuWysYiDc3kwH3IlPYcbnPyoOT2B/GT4nfGP4vftHa3NaOkx0q1PnJpNk3l6fZRA8SXMrlY92P+WkzAZ+6FHFfe5Jg69Sp7aLUYLdvZ91br+R8/RpTfvLY+gfF//BQLxXqfgey0jwvpEek+J5ojFqWpsVlhiccbrOLn5nHzZkyIzwA3DV8VWC+JfGOvFU+16zrWpyl2yWnubiRuSzMSWPqSTgDqQBWlY+F/BWkTF/E2tDVJw3yaZoUiTufaW+ZTbIPUwic+w616npct/qFjJo/hzT4PDmlXAxPFZl2uLlP7tzdSEzSr/sArFnnYK+rr/U8DTbpRSv1/rV+S28z38owFavU5cNHXuY0WlaL4QlME0dv4m19Bh41bzdKsH9GZDi8mXuFPkKeCZeQPdfidocWq6T8OL3WZ/wDSk8KQeZDsVWDzXE0nyogAG8NwAoAUDtil8E/CnUtTjL6ZZD7NHxNf3H7u1hHfLH7zD+6vNfZGr/D7SdVn8OeINMtI9Q1GTSrWxhfbuwLTKGSOIjaOP4mwq8d8V+U53xXVxOPoYTK489Ruy9Ze6rdl57dW9z9BoZNgssnCrmc77tpW0aV0n2vq++mzPkTwl8M9YvzEb+I6dYOAwQcXEiH+JmwfLQ+uMntmveTNovgvTkt9EjgZIhgjy9hBI5x3+rHLHuT2+gLL4R65dWDQX89naNM/mO7B7m46YALq0aj1PLc+grkdT/ZeuNSJY+KTGCe1jn+c9fs3hVwrgsFinj+IYyddN2k7OCV2vcim5pv+aUU7PRR1R8Nx1x3UxVH6tlllTX2Y6X9W9H97/I+QvEuuy6tOkolttOjztMrykHB6ttyzkfQUaN4G+GniCWOXUvG322+DoDpiW8lqbp3IWOKOaQ5O5iASF3Y6Ada+jbr9jD7Uxd/GDZPOf7Pz/wC167v4Y/speFfAPiKDxVq2pTa9f2T+ZZpJCsFvDKOkhQM5d1/hy2AecZwR+6Z5mFKtg5xwGcVKMrO0aVKK+TlUhKV/7ynGz1Ueh+K0sRip4iDxGDjON9XObf4RaVvKz7X6n//V/QfwN4Hh+IXgvwx8RdGvLWfUNb0XTtQng1GMywSTXNvHJIVZMMgLsSFwQOgwMCvVtF8UW2m6VLYatb6VpNtb3H2e4awuV5ZCA7rGoLMuflJznr2r4s/YD+LEfir9nfwzaRzh77w0kmiXUZPzIbViYSc9mgaMivvKyTwRrtybjVNMtJLmRPKd3j4ZRnhhwCeTyRmvzjibwhpVKyzLIrU5z1le7i7+WtvSNk/I+uwfGar0fqeatzjHSLXxK3zSfq7/ADNHWdX03VbS30zRLuPzdclNmZo3w8MESF58dCjLECFBwQzg1yHizwLp2uanDpVh4hFtrOkQRXOl2chQyQRsWVQ7/wCueJ2jOMklSmR0rF8U/CHXSLY+Eb2Ke2t3Jiiu3KTQoQflWZQxdRn5dw3D1IzXn3ij4S+M9a8VJrDNKZ5fskTubhftUCKsVo00cibFYRxSXLqV2ujSfdzgn8yx3D2NjOpTzbDtRVrSXw/evPa9ntonofSYN4WkqdbL8Wk9XZpXT80/7ujtpvq0zW8eaDF8bvDcPhnxVfx+GvEHhO9XUbiHUIUudMuPKUjdcwuyxzQMp3Z3ADqMgkV8V2nxQ+F37P8AbajD8OLDTvHfi2fUpr9dbewSx0vTJJFCGKxRczNEOcKrrGc/KcV+m/xN+HHhn4heHX07XbbzCnlqk6MRMke4bvmz84A+bDZGeevNfHvhz9kTw3d6O+uapJ50MjSNBvDBPkYCNpFjZWMTHO/aQcDjANejw/mFen/wnV4yq2TkrWS5U1dzd1a11fWz3tulNLB4LF0pYmM/Zq6Tjq/ed3aNtWnbRPbbXc+C/FXjDxL8QdRT4lfGC6mu1uA0djbR4ha6SJsGK2QAiC2Vsh5QD82QN75x5ZF+0Fb6D4ltZLrS9M1bTbB5Gg8NC2L6XHI6lRI8YdRJMmdwllZ33AFieldR+1p4H+I3gPxvPpPiCdJo7m2hlhvbUbYpLVhtSK3QBRFFFgoEUADHHHXy/wCEXwC8a+LZvttho000IUypvKRPMq9fJSRlaUj0QNX2mLzTB4ChOvXaTWltrdLLz8/0MqeX18TXhhKStF636W73PqPw78U/id8cP7G8F6dokEUESPbwRfIDKsjbjJcuRt/d9FcFNi8Dmvuax/Z68OeB/Cstx4z8RK2vSR5t4LJVNvDIOcFW+aQdiSVHpk4rlvgh8H4/CHhUavq8L22pX4GItxje3gX7qN3DsfmYHpwOorudT09ElK2NrLc3B+79+d8+3X9K8bD8B57nEI4utWo0KE0mnObvGL6uFlFu2qvNefY+kzHiPA5L/smBcm4P3uSKbnJdOZt2V9NIu/mhket6vq4stO1Sb7YINlrY2sUK20TsSFUmJBjJJHUe+K9u+JPxZ8C/s2+CLfVfF84utWnjEVrYW7A3V468ssYP3IYyTl2wo7/MQK88+E/gnWW8eWWra+q2cdmJZorWbHnSuEIDBOSoQndk4ORxXc/Hrwr8CfD+laj8b/ir4attcutDtY44ftTSTea27bBbxQu5gBeRsfcxyWOcGvusJkeQYLD82QVY1p07qVZttObS5pWS5bpaJxTVnyqVrp/L5Nmf9rZxQw+fYep7GbXLRpKKlJt2jG7a5VJ/E9/K9mvgXWP29/il4juJrzRIrXwtpG8/NBZ/2te7B0WPzfLtw3955CBnpwNp7r4e/t7+A9HKjxRo3iW/1CaURy6pfX0F4/knGWEKLbwQDP8AyzhjAwBlmNcZ8PfiJqnx31+HU/i3qF3pvg25vv7L8O+AvDSvZJrF3gHyQYzCskFupHnySSqAxA+QHFe+fFHwj+zt4S0OOP4ofBK98L+H5ZEthr+lraS/ZHfhDLJYXLzpk9CyuCeME8Hhw9XHTi8TTrppfzLT7ldRXZuzsf0nnmWcHYStT4fxuSyjVl9mhUi5f4VKXs515L7UY+0ipKybkmj7h8GeNPDPxA0C08TeEr+LULC9iWVGjZS6Bv4ZFBJRx0KnkGsz4keLF8JfDXxf4wsbiLzfD+ianfq/yyLHNaW0kqhhyOGUZU18RfBP4R/sZReIyfAniJ/GV9cKzxabcyNO6hf4vKighfaOhMvyetdX/wAFDfiDpXwp/ZF8V2FksNjc+KUi8N6fbQqsY3XzZuNqrgYS2SUnA9PWvrsBiKlanzVOW/8Add/6/E/lrjfIMvynHSw+AlWcXqlWpeykl2s5Nyttflij/9b86f2V/j9c/A7xu41CaRfDeueXDqSrkiFkP7u5CjrsyQ4HJQnHIFfv34R8eQeILO2vNOuVlV40kieN9ySRuAUYdmVhyCK/lir6T+CP7TXjX4OSRaYS+seHgxJ0+SUxvBuPLW0vJQ99hBQnsCc162X5pPD+5JXj2PKzDLnW/eUnaX5n9Reh+MZ7ZxA5yuM7H/XFd8bzw/4hjiiv0UtG4kRWJUhx05BH5Hjp6V+PXw8/bb+Fmvwq0vi0aXOwDNY6/D9ldGx92O6QGJsHpk857V9X+HPj94b16xkn8OzWutXUYOLez1C0kZwACZAVlJ2D+JtuR6VpjKOXYym+eyT3Ulv+aZjh8bjMI1zJ+q/q59nzeF4kszZ6fd3cFsw2lIp2b92cgoN+/AOe2D6GtAXWm6FpscFwUtbWMJBErHA6bVUZPJ//AF18on45eOdG1q308eGYpLCWIy/aP7SHy7Thl4hI3AYO3uDweDXzt49/aE8Tajq11oXj+K6ttH+0G4sb6zUPDGgYbBKqjcGTIUtyGz93rXxVSllmAjKrgaUHKS+ykrrXoul76fgfcZY8XjKihiHJRT1vq7/r/wAH7/oH9qT4Tx+K/hxL4s8MSF7nSmeWWR44pJfsG4iUQSFC8YRvn+QgkA5NfOP7LvwE/wCEn1ZPGGqROuiaPMCkrZD3l0nIRW67EPMhHXhe5xoN8VvEekWH2rwpqjT6XdI0bxxyedbSowKspQ8ZIPIADe1foL8KJorz4YeHLuHTYNJhubFJorO1/wBTFHJlk298MpDc5OTySea+Gy7hrL8xzGFeMOSjBXdO3uuS2+XeNlttZs/R8bxBVybKp0qM1OpN2jU2lGL3TW9+z1td9UjN1fS3WKSCKVhDI4dlIBYY7I/DqD9f0rzLVLG5jVlgmuI88ZSeVTj/AL6r6BvbATHg49a5O50ZXYriv2HKuG+H6PM/qdN8zu7wi9fmnZeS0Pw3NM1zGp7tOtJeja/I8x+EumS2vjyCWRppNtrcqGmkaQ8qO7Enmrn7Y/w28S/FD4Haho3hGJ7rUtPvLbVEs4/v3SW28SRoP4n2uWVf4iuByRXsHhTwsbDUf7VkXZtjZEBGCd+Mn6AV6NWeeYTAzi8JhKcadLltaKUUt9ktOp7PBee5jk+YUM5cuetTqKac23e1tHfWztbfbY/KX4G/Bv4ffHbwL8O9TtPFN34Y8W/DV5LLUtPttiXOY72S6V9jlJIncvnzQGHVSMrXtf7b/wAYfDFn8Nb74SaFcQ6x4q8UyQW406zYXE1tbpKsrySKm4ox2BUU4Yk5xhSa90+JulfsyjVDqHxdXwZa6msYdptZns7W7MbZwWaR45WU44JyDivmXxD+2r+wl+z7YyxeCL3SdSvk3FbLwdYJczSOeoa7CpCM9CWmP0NfMQyqpDDyw8GlzJJy1u0lb4dk7eZ+x4zxNy/FZ3Qz3Fxq1FQnKpToPkUYSlP2jXtlecoKeqTpp29263ftP7Lvwm8M/Av4QRatqojsNWv7Mal4j1G8PlLDsUuY2d9oSC2QkE/dLbmyc8fgZ+31+1gn7TXxQis/Cksg8C+E/NtdGDAp9tmkIE98ynkebtCxA8rEoJwWYUftY/t9fFD9ppJfCtpF/wAIn4FEgYaNbTGSa9KnKtfTgL5uDyIlCxKeSGIDV8HV6+Gw8KFKNGmtEflXEOe4vOsyrZpjpOVSrJyd3ffZLySskuiSR//Z";
const LQ_ICON_DATA_URI = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAASABIAAD/4QB6RXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAABJKGAAcAAAAiAAAAUKABAAMAAAABAAEAAKACAAQAAAABAAAAgKADAAQAAAABAAAAgAAAAABBU0NJSQAAAE83Vk1OQlJKS1ZQR081NkxDRkFHVkpORTdF/+0AOFBob3Rvc2hvcCAzLjAAOEJJTQQEAAAAAAAAOEJJTQQlAAAAAAAQ1B2M2Y8AsgTpgAmY7PhCfv/AABEIAIAAgAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2wBDAAICAgICAgMCAgMEAwMDBAUEBAQEBQcFBQUFBQcIBwcHBwcHCAgICAgICAgKCgoKCgoLCwsLCw0NDQ0NDQ0NDQ3/2wBDAQICAgMDAwYDAwYNCQcJDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ0NDQ3/3QAEAAj/2gAMAwEAAhEDEQA/APx6ii3YOK9i8CfAr4rfEy3N38PNL/ttUDGSO1l3yxbCAd8agsuCR1HceorzWC2MsuxAOWIHYD8TwK/Zr/gm58J/GWga/N4vu7O7trLy7iXzkz9nuCyrAkQkXKP1Z2AJxtXPanxzneIyrB0pYOSVac0kmuZuP2mkmn7qs29tk90z0eCsowuZV8RPHwk6NOnKTafKlP7EW3GS99ppLfd7RZ+e6fsaftTSZ8nwRf5CkkFXHAHP8NfonbX37Tmi/CfS/AOm+BdR32HmtcySQMkXksjeblioGDuY5r6Y+OPxJ/ao/wCFoalofwos9V0vw9o9tawC4TQTfJfXkiGWaSOWSNgUQMsfynbuU9815dYW/wC158aJ7n4Y+LPEMtktxZPfT2l3YDRnubVXWMgvGgkaMuwBUABhkZr8izfjzN6kvqdT3p3skqUtW9knz2P1/IfDDLa9COYNwp0muZuVdXjHq3H2f4XXqfmRepqGgeJbKLV/KinmBcQrKsjKoJCsQDkA8gHuQfSuu0zwx8SPGl9HJ8ObF9YvLOcs1rAd0kZiYsSVXLD7ynp0INet+G/2SfFfxK+IeteF9N1UX2v2N7cG/vSqpbQGykMGzcM7Y1Zdka4yTz13Gvqj9kX4F654X+ONzcWd+b+x0O5uIdS1Ow3NZG6tYzE9oJtqq7h5QHX0BxnGa8ylnmKxOHo/V1zVpTUG/ZzUL3tJK9vhTbu306XsvVxfA2FwOOxTxXu4aFOVSKdam6luW9Nvlv8AxGkklH7Wl0rv5R1T4fftZXVzdTWngi/xesGlRo3AUfKCAdvfFe3aZL+0rBoTaXqPgLUyV2EKsEhU7AW5O3oWPPtX2B+0p8Q/2kbD4lReGvgxb6jp2h6ZpsUt7fpon9oRXd5cuzeXHI6EYhiVd20/efB5FfGfxZ+O/wC07onhW6sfHmr6p9hvIXWW2s9Jg068uIeBIEkYxsFwcOVzgHpXHnGZ/U8S8FUknU20ptJt9OZzt5F8P8DrNMFTzFKMaTXNZ17ySW75VSb0SvbsReEviZpvhjTJbLxLMLe/m8y9ugxBZ/K5YDByfnK5wMdu9eYS+Nz428WWt/fTFI1PmhMnEUWfkQn++33m9OB2r5v09r3xPqX2y+Ui5uQoMCNuWC3i/wBXDuP8CdXc/fck9MY+qvAWg+BbNI5NZljkcclYsy4PtyiflmuSGEnh6KlibOo97bLyWr22ueTj44D69UllnN7LaLlrJrvsrX3tbRWTPcLr4x6B4f0zy0ikWFFxLMIyXIH3Y4lIx9WP4A14Zq/jzxz8UJZLXRYZNM0XO0LF/rZB6vIfX2xivYNVm+Gs9rDFp8ktm65zJ5yRFvTKbttcndHwtEhxqdtKMcCWWJCfrtcVnHGxSs46nDTy+lCXOlr5nz1qmkLoha18xEbBD7XG73BI5rzvU5Y0QmCPp/ENxr3/AF+PwyiNcyavp1vGfWdGb8AN7H8BXzX4z8X+EbOQw6bcSalIP4mJWEH/AHeGb8cV7WW13Vdoxd/QMVBRV20cdqk+ctKSR6Mcf/XqqLIx6W985U3s4KWsTNtWJD1lcDn/AHR1PXpzXHXmvTX8/mAZJ6DGAP0wB9K96+EnhLSNcvDceIrlJTINkMecoGPXPckDv2r6qKdON5HiOKc7xV7H/9D8sbGwa4uFhQZaRsD8T3r9SPhS/wC2B4J8L2mjfB0a1oulXSx3B/4lkF3HcZjVEkUXKMUyij7uNwx7V+amg63L4c1NL20true7gkEkU0cCSojKcggP8rHPqCK+h9O/ac+PCzefb694kkkzu/48rf8AHng18l4nUeJ8wxtGGQ4eSjR5veanrKWjtyxeiStr5+R+l+GE8hyzLatTNMTQcq/LeNSStGMdYpq695ttveyst7n7Pfs2+K/2i9PvtV1n9oPxNNqFn5CQabpklhZ2chmLbpJ3MChwqKoVQxAJYnBwK82+DXxyfx7+158QvGxZ30q30j+xtIhZjsFnY3EKNKo6fvp2lfPdcdq/MS+/aL+Nfiq0Hh/UL/xJOt4RB5Ntp8cUk3mHbs3R4Y7s460/wtp/x1+H7T+JPC3hrxboiNG9pJcx6SZEMasC6HfuXhlGT1yK/M54LjunR5MdFqad43jLddW3FP8AA/SaGG4NrzxGIw2Loc1SPJy05x5Ip2/vN3duut+ttF+hnxO+Lr/s6eCdZ8D/AA+RZ/iL8Qr7U9b1O+i/eNplpfXMsglZh9wQpKI4Qesm5/TPzt8Ibz9qPwP4bz8GbTWdO07Vil1JcLp0d3HeEbv3379T8zEkl1xuGOoAx8c694k8V694kudf1qw8QalrtxIjTzz6eoZjEAEUp93auB8uMe1em2Pxp/axkkH2C88WyKMBU/suAqAOgA29AK4K2A4ikqcoO04X/mik3e9rJ73e6Te7vfT3qWIyvB4OVBSpVXVa53NqSajblVr7Rsra2SSskfqh8AtW/ad13X73Vfjbrc66NbWxjtrCaxt7SS4unI+Y7Bv2RqD6BmYdQDX59/tV/E68+JHxm1bRPDkz3Vrpvk6BZiEllPkZmvZQBnOXLRgj+6MVxGqfGP8Aa71exfRroeJ/LuFMb+Xp8NvIwbggyKAR9c19W/sjfs733hGKfx345SNNa1CIwWliSJTZQMwd2d+hmlYDdtOFUYySTXTlGRZvWqupm8lbS2rezv1S62+V7nzeNx+X4OrVxOBceeUXFRppqMU1Zu/e1/ntpt8y+Ffgf45vNlw1tLbGfDFSvRR0LDHX0HOPrXb3nwc8dWTZt4r5VH8KMd7H9FUV+sEGjWdvEFEa7vXFYOpaLFc7hyFP93g/4j8K+7hlNOTvKR+ezxMo6RR+NvizQvFmhN9m1WVosni2eQ3M/wBWX7qZ968zl0p5pd17I9up6iNME/pgfka/VzxV8JfCk0s9ym+KdlbB4bLt/ESQWJ/EV8EeO/DPg/Sr6e3bULq7ulLAkqI1U/Qhif0rhq4aNJtKyOiE3JXep4vf2nhy0tgZ3BOM/v2LMf8AgIxn8a84vZdCldjBEZcZwFUIv5Ln+ddXquiafC7z480dhJJx+XU1x94kcmUyI4wP9XFgD8cnn/PFKhybqTZs4Tlpy2MOSVZZPKtolAzzzwK9q+HOr6fZ3UGm6TBdapr2ostvGUTCRhj9yMZzj1OBXjMFulxcLb2scrOxwAGUfr0H41+mn7MHwZ1rQNPPiyTSLaC6uUCQXBL3VyyNywSRgsMYbp+6DE/3u1dVVprlN40ORczP/9H89dItsyHj+I/zr2rTNJFvKsO9JGAGTGQyZPowJB47+vHavM9GhG/kjhjnjHevpHwl4I8T6mypp+kX1020MohtpJN2ccAqpHfNf01w/h4Ripz0Xc/mDinFzcuWG/bueh/CaG3sPH3ha7ubdWS31azdyeQ4Mq4z249vxr9CPjv8QpfAHhq00q8WK30i6h2vIq75n81d28MfkGSdxGMkZwc18YaH8Lfippc9pcy+GNVgiSaOZXe0kCrtYHdkjjp19q7n9ubxb4iWxi0bTdHu9Us/t6WNs9pEsvNwjOsTAkMTyQm3PTpnGfhPGp0Kn1WphKibaknZp2s09fW/4H3vgBhsTOpi6GKg4pOMk2nrdS79rI8lia3164TV7LawnCsWHQnp+HvXt3hfT723CNg4IHI5FfmX8APjJBYeII/BviK6Y2d1MyRyS5UoXPy7wwBUg4B7Y5r9XvAuoQRFNNuCkgdSF5BzjuPav5azTD1FW5Zqx/aGXYqNTDaa2PRNHsopGVnQEH2r1fSo0hICKBjpxXnOntGt5HaowDORge3rXuMVlZJZIkIaSbjJUZx9a8zD8zuovYwxlotXW5Ub58gcmsi4Ro8/LXc2+mNGuHX73OcdKS/0WGG0lu7iRUQLkkkAD8a9rCQqqV5Hi4irTtZHyn4v1Dyp3xyRnivgH46wXU16l/YloxMMsqncRIvUhT0yPSv0U1vwleeI9bez0rbIzZKnIwQBk18FfHPRdZ8N68+leIQYVUedby7NxVT1+71AI9K+WxuYNV3GXdn0WAwtOpFRT1tc+MdWtfEVzCWWZm46hcc+47Vk6T8P9c1J/tWqXkMFshBYyzpFkemSeM/n7V2+sXdzeHy7HVrdXU5BjmkhY/UDI/DFdN4D8Q+KtO12C3srnSbW/BH/ABMrpY7iSIf3k8xW2Y9UQNSjiq0YWg0vlqe5HK6PxON366fPc+kPgb8EfiBLLDrHgzw7aWcC4K6mukS30wx/ElzqAWJT/tR5HpX2T8ULvxJ8MvhHr/iW612c+IYrJvsczeXKYZScbsbFQE5wMA49Tisf4e/EPVjosEd34o1PxhclQHkdXgsY8dcR5DPjsG259BXyb+3P8fI/+EOtvh1pUbLfazKJruZiC0dtAehxwGkYjCjhVHrW2FrOrUUYvU8aph6866jOKUU+i/zs/wAD/9L7k8Cfsm+Bv2aPhfq3jbUba18UeN4bVn+33kQks7SWVgq/Z4JAV2RlgS7qXbH8IOB8w6r4+8f3IkuNV1/ULlyxKpHL5EAwR92OIIijnoBXtvjv9t6y8RaFqGiWGiJc2l7DLbTJPkAo6lWQ9M9c549q/Mb4jfHyfRNPTS7DTyLkcrNKSUx3AC4P616sM9xUpvEVW731vul5LdLyPma+S4ScHRpxsraeb637v1PfdE+Lfj/VfF9l4H03VLpp9Vv4dPhDSs+TcOEXgk8ANmv0o/aV8A3+m/BySPw9cmGbSp7e/imwC/2i2QKJD33cZ6+tfgN8CPjBqFt+0D4I1jUjE8cXiKwZlVeAGmVRgkngZr9ivi38UPFXje/v/D7zmDTrZmRYU/jbuW9aOLeI6GNhThTS0T2Vrv8ApH0PhfwdVwmJqVo6aq/XRf53Px01fwRpvijVb7Vb7Sru31R8stzp7ja1yuB5zCQknOMlRjOTX0R8BvEfj3w9eE6vay6lFZN9g89STGCu1yoPTdtwcelet6T8L73xDqsem2DC282TDzkYRN3Vj3JHYV9WeFPhh4T8CajpnhHRZHuW09pLzVLmQ7vOuZgoYFegwIxhe31r87zDE18VScq9v1P3LCYLA5ZP2WHu9G2rtq3zv10R8ra98f7zwxrT6ylvLcC3jeJoGBEkTMeJNpxuH06Vj3P/AAUHtfDelSRWNpeXFxyWJXGW92Iwo/CvsH4ifD7QvE9zPLLp0NnEsZ2KiAPK56NIcdAOijHvXkPiX9l7wjq+kpf6PCGtdo8/TGUNErqOeRhnGeQTz7183QjhlVtNPTs/0PVrV6VWktk33V9eiv8A0j5wsf2//iT4rnjt9KlisVLDKQukkhB6D52/kK+ovA/xN1rx3PFP4s1UlWXhXm3Oue237q++BXyhdfs3+AofFdpfa54Pu5rW0SFJrfTjsF55AwA3mSosZkwN7jcT225r0rw78G9Lu/FE2oeFtP1PwNpShVXT7bUHu1CjvL5wePcTg/JjHQe/bnGX4Z0m8PiPz/4DPGwFOtO6xWHcX3vF/NcrfyP0S+H2hvoWuW+t6XepfWrArIjk5Xf1KnOP0ry39r7wLY+LPBr69ZYi1PTnLW8i8F42BMkR9cgbl9xgdaPB+ov4WeDS7aeW5ywVpJjy34DAruv2i0VPhDqZlcRSzLAYSOG81XVxgjuACa/NF7WNGpCT0i76/dp6nbSwk8PmVCd92l8rn4h6F4L1T4heL9P8IaeII5b6cRGSOMKUXqzseThQCTivsLxOPDPwX05fh78I9Ji1XWUQtf3rRiWQuq5Znc8nGOg4HQAV87aFrU/gbW5dasgq6kQ0Nux4CmYFd34dfwrR+EPjqST4gjSNYiD/AGtpVmuJOZFDKS0m7sMdewFelXniJOLpv3Ir7z9HwuXUFz1q6u1su78/l06nuvwfvNa8e2f2+5iis7n7U9rcCLMcUihVcSYGMH5irf7ua+Cf2kfEsnir4nakF2/ZNJP9m223GCkBO5uOCWck/TFfdVt4ktvh78J7zVLJgt3fST/Zx0fMo2o35DPtX5na/E7TSSyks7sWYnklickn6162RpczrNWMszy69apKHwJ2X6n/0/Bvh9cw+M9MSa3mVg2BMrN8yuOQffcPzruPE/wd0LxzopsLw/ZZ40YwXCctHJjgkcbgT1Br4F8H/ELWvhhrNnq9sjT2a/JcwZ4kiYg4x6jnafwr9afhZbyfE+3g1Hwwhvba4jSbenEUStyRK5wqsnRwSMGvhs9zOpg5wniZ2itL9Hbv52Pdy/A06tKTpLfX0PyeHhHVvht46tINYgaK60+8gnSUZ2OscgZZIz3U44Pboea/bC/t4Z7291SI5Fxi4jb2dQw/PNeWftS/D34TaP8ACmXVLvVU1PxbE4jshYlTbwMcF1klIwwwDwvfBrkPAPxIbVPBn2S4fN5ZW6ISTyVAwPyHFcOHzyjmWHdajqou1+my2+/7z7jhXAyw1WVL+a35nrHgiHxjr/iefUdOcWeheHCuoaxeuMIlvEd7Rg45klClVUcnqcAV9EfBc/2pa6n4tvxm6vpnmVTyVMzEgc/3RxXjEeral4R+Ckv2tUbT/E2oWklyoyJBATtJb/ZbauM/1ruNK+JngXwz4XWO3uo7OONjLI8sgUsAoAByRgDmoxeKVJRcumrv36WPqK9CeI9pGlG6vyq3Zb39Xdfce5zWj3UxjmMYK43biO9Rz2A0l1u7XmB8CRR0B9RXiHhf41+EPHnivStH8J3i37pIZtRnjcGOGBVbcGwT944AB712ja/NpXiW50Ody9pNiSAsf4X7D6GuGhUU4uo1bU87EYKtSmqc+17eVz0C60vTLxRLLAjbgD04NcVr1rHbw4iRY1HQAYroY9QS3j2OwKjlfp6V45438YrDIybuBwBnrWGYVbK3U6cowtWdWyehW0stfeKLC0iPLTqW9lByT+Ve2/HmO18T+CU0i358m5WU4PZFYc/nXyZ4a8S3aa+lyg2vIwQHuFJ5/OvQfHHibUYNC1GWFiD9ncKOo3uMD9TXh3tTnTa+K1/ke9mODn9dozi/h29Wfln8Rpo77xdLa6EPNgt38sGP5gWDHgY6kdPrV/wTpFxd6kxUNDc3p8ppAMMIuAR+Pf2r0vw54ag0JJdTvTDErLIqRqN11PI4OEgUknc3QseEBz1qbwd4y0DwDq9xH410GLU4rlSkiQTNDPaIeP3DjK7l6fN78jJNdFOmqkVTWiPs1iY027K707fheyv8zkfiLqkepH7BE7i009VhtIx91gMh3Y+pxx9fz+TvEbL5jge9fohqHwt8N/E2zuNT+DOupq08al5ND1ILZaomf7mT5Uw91I/OvgP4h6Pf+HdZn0fWLSexvbUlbiC4QxyI4J42tg+2e/Wu/L04T5GfU5xLBVMuTwbso7p6SXm09ddddn3P/9T8t9QsI3mWCcDyzIqMuOqg5I+hAxX294PutW0n4caV4d0uaexhdX1C5t4XZIZJ7jDZKAgE7cDnPQelfMWn+F5vEvibTtOj+7cXMcbkcYVmBY/8BRWNfX2sb/s8htIxHGihEI6Ko+UZ+gr8p8QJuc6WGW97/wBff+B9twjThHmqz2X9foeAfGTxpNqsWn+HrW4keG0i86csx+aWT5APwAan6brV9p/hyWbT5Nk09tEoPvgV4j4s1qO91K7vUcBLidimOnlRfIh/HBP416roDC88LW0yHKmJfzXivWy3KVhMFTpRjbq/V7/ietl+O9ripzvutDsPg38avifqGrX+mpc/2w1tG5l0a4O6K5tF+WQIGyNy9gOa9C03w18LPEEcl74t1u/0/UPOyNOmjkJiBPIKvx8vQYr47t4NZ8O2dx490SSa0ubXUViguIiVKSE5GD39xyCOvFfUnhD9s3xvp9ver4+8KaR4invI1SOeOIW0ykZ+9lZFYEnkAL7V6WKwMZPmjY7sLm+Jp827720PuP4WT+ANK02HRPCF9aIifNtAEc0rHnL5ALH8/avYNfaK7htr1GH2i0bIYHqp6j+tfk34+/ah0TWLG2tLbwMmnXMVtsF0s4jkE4wQVMajKAjPPNd78Cv2gPFWrSnRPErvPbSKDHO+WZckjDHuvoeory8Tg506TlJaHbhcUsRW926l2Z+jt/4kEVoSG7c14trE0mqTm4kyFHTPrT4dSfUECqcjpkU67s5Y0G7PJr5XETTndn12CSorzZneHlEerxsTkK27mqf7RWuzaX8N7toH2TXs0NvGVOD8x3Ngj/ZU1p20QilBXjkV5Z8ZrDxL8SNd8P8Awy8F2Fxq2pyb7pra2Xe+cbV3dlUAklmIUDkmihT56iikOtW56qqydkup8r+EddvrS31HVmeFprcrHBc34aSGNtuTnnJPPAB61wepfEOGS9WLxLciV5EybqCEiBWJOFxtVhxgng49TX6Z+BP+CZfj/VdHaL4j+MbLQop5jcDTtPtzqMsTsoUlpGeGJXwACU3jjqa7K5/4JNeC7qKSOT4javtkGD/xLLcj/wBG9a+sw/D1dy9pKG/p+p89iOOcvp1XGFS9utpNX+X3H5j6JrkNjZSapp9wskspDQzxvgxgdGUg8H+Veu+GPHGj/tA6rpXwe+MKm/uL1xZaHr8QUarZXMnyxIX6TxO2FaN89iDmvtHSf+CSvhXRzKtr8UNZMUw+aI6Zb7N394Dzute//Ab/AIJ8/Cn4J+M7b4iX2qah4u17TmL6bJfxx29rZykEeckEe7fMATtZ3IXqqhsEa4bhKUa0pt2v16noZx4u4bE4CnQjG7gnZWfV6u7116/dsf/V+fvhj4TkutfutRtwAljCSj9hLcZVcH/ZRW/76rU+MGpjQvBd1aWMpS7mZYQQcN+8OCB7gZP4V7R8OfD1xpHh+OTysvcxG6KgfMc8IMH0jAPtk18S/tN+J2tLmLTYm/e2kTyuB/z83J2qD7qgJ/GvisPlf9qZ1zT1jF3+S/4P5n0eIxX1LL7R3lp83/wD5P8AEWu2qtIsUwAiAjHOeF44+pr6V+Dl4dX8CxSuP3aPKm7vgOa+H7mxki4uEYMwB+bg4PQ8+tfZvwDvIV+HM1mGXzo7iX5e+3P/ANevts0wajSdlsc3DWKf1rlk+jPV/CHhfQr2yvvCXiiKd7Ge5D22oRZYWshPEhXp93qCMGvUbP8AZae+mmfw54j0q/hjKmCW4DwuwOOoTzF3DPQHnFeT+GP+E88O38l74XnPlTNloJiHRx6YNe16b44uLORZPEvhp0mf7skEnlKzd+cfpXx2KquD3uj9LwuCVW7jPkfVNXXyOW1v9lYaVGL/AMb6za3Vwlwv2fSNK3Sy3kZQkEyEKYxuwD8owM813Pgb4fWXhPSS96kX224O51j5SFF4SJT3CDqe5reTxTLqMIXT7WO0WThtuWkYHsznnFak0rRxRwzPmV+SP7q14OYZlKUPZI9vBZZTw8/a83NJ9dj07wbb+ZHGW4BOcn0r1zUtKtriL5cA7eD0r50X4heHvClkJNRuo4ggxyeuK8f8W/tC6/4mm/sfwijw25ypnbIZ/oOoHucfSvBhh5zbdjoqVVzaM9v8W+JbLSJ00yxkFzqM0gigt4fmkkkc7VUAepIGTX3fpC/D79kD4Zt4o8atHc+L9dRXuxEQ15fXQAItYM8rb2+QC3C5y7csBX5v/su6Ba6p8f8AwXaa7J9quZr9rxw/OWs4ZLhePQNGDX6+/GPwz8HbTSbz4rfFHw/Z6wfDlkWSS6UzNtDfJFHGzeWWkkYKMryxGa+yyLBOnQqYmm1zLRN7Lq2fPZlicNPNMLluYQqTpTabhTtzzbdoQTbVk3u9Xror2t+f2sfts/FrxVcT3fhq0Tw3pKn/AFltZNqtyIweilwsG8/xM+AO2Oh2/A37cPhzQZGm8S6Dr2tagSF/tK81OK4l2N9/bbrHBbwD0WJRkfeY1znhj4p6r8Z9fXVPiZqF5oXgGO+h0zR/B/h7faLq17McRWSNEYhIIwVM7u6qoZQNgYV9NfETw38KPBnheS48c/AtbXwzAFW41DSmsbi4s0YhRJJ9nkS4UAkZdXbB6mpw9TGVE8RTr6L+aL++yuorz0Z+z53geFsBOlkmOya1Sdly0qsU+nue0k6Uq09VzQTnFSdk3I+nvh58TvBnxP8AD9v4h8JajFcRTqS8DSILmBgSCssQZihyO/BHIruIbq1uWkW2mjlMR2yCNw2xjzhsE4OOxr87vhT8Pv2KL3xVDP4L1K58Q6hcA+TpF8k91xjJ/dG2VwEzyzNtHcmv0MsLKz0+0jtNPtYrOCNQEghRY0QAYwFQBR+FfV5diatanzVOX1i7/wDDfifzXx1kGX5VjXSwKrRi9VGtS9nJLtrJuVtr2SP/1uo1zxNbafZ+eHWLZCzSFQVARVIYAcYG3INfjt8Udfl8SeIbm8mO7zZnnYdeW4Uf8BXAr7J+NPxXgvrCfRtGV/PmjaK5lkIZgGOWyQT8x7859ea+FL+AyytIQxZjlifX2r6zhvhpYKi5zjaT0+R5OeZ3GvWVOErxj+bPOrvcZCzZP1rrPA/jefwrdPbnP2adtx287Wxg8ehAH5VSu7Js5I+lYMtptfdjGK6cxyznTTW5ngMxdOanB6o+9fBvxY0N4oRNIuWIBPYf4V9PWnibwvrmlG0vJoyjjIyRwR0Knsa/Hi3D2kwZZCQQCTGWXB9OcdPyruNM8W6xbIoiuZhDu27jnG4DOM9M4/SvyrN+HrS9xn6xlXFD5bVY39D9Nf7e8OeHFZo7gSY6MTXkfin4syXUrWOh/vJ3OC/Zc9yf6V8vWWq61rBEct1IysegIGR9cZr13wvZ2dtGJZ8EgAYxk+wXvXy8suhRd56s+rpZlUxOlPRGpb6VquoBta1Ay3UkTLl2BMcZY/Lx90Enp610+nNFoUO9FEl3L90Y+6P6UG4lkXyo08qIHIDdc+uOgrOeYxFio3OxwO5avNxOKSvY/Qsg4YlUSqV7xj57n1F+xq1zd/tP+Drid97q9+WPb/jynGB+dfsP+0j8PtZ+J/wb1/wl4dw2pyCC6tYiwUTyWkqy+Vk8AyBSFzxuxnivzY/Yd+GNzZePbb4q+Mbyy0TTNLguPsa3t1FBLdT3EbRDYjuG8tFdmLEYJwBnnH66f8Jt4KAyfEOk4Pf7fb//AByvrOHYKrl84V9FJv7mkr/5H594hY2WWcUYbGZWrzw6hLa6U4zckn30tf16M/Mj4OfCr4c/GP4daH4A8W61d+DvGvgHU9Q8+0DJbXckV3Ms2/yp9p3AqqiRfmQpyCNtfTf7U3xk8KeHfhpqvw70K+j1zxT4itDpdtp9o4vLlI5gEkmmEe4ghM7QfmZyMDGSPeNf0j4PeOZIpPEtt4a12VcCJ7sWlzIPQKzbmx7A1seGPDPw+8KIYfB+maPpKu24jT4YISzHuTGASa7KWCVKjKhTnFOSs5dWkrLS9r263+ROaeIGGx+aUc2x9KrONKcqsaDcVCM5y55WqWcuRzV+VwulopdT5+/ZD+DNl8MPh3DrOpWLweKddTzdRlnRlkii3ExWy7gMKq4Z8dXJyTgY+s6pS6np0OTPdwR+u+VF/mazpPFPhaH/AF2tadHj+9eQr/NxXq4SOHoUY0aclZeaPzniPOMfnuZ1s1xabnUk31dl0ivKK0S6JH//2Q==";
const DEFAULT_GAME_LOGOS: Record<string, string> = { free_fire: FF_ICON_DATA_URI, lien_quan: LQ_ICON_DATA_URI };
const gameLogoUrl = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.logoUrl || DEFAULT_GAME_LOGOS[game] || "";
const gameCoverUrl = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.coverUrl || "";
const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

export default function IndividualAccountShop(){
  const lang = useLang();
  const [items,setItems]=useState<Category[]>([]);const [offers,setOffers]=useState<Offer[]>([]);const [loading,setLoading]=useState(true);
  const [gameFilter,setGameFilter]=useState<string>("all");
  const [cmsGameTypes,setCmsGameTypes]=useState<CmsGameType[]>([]);
  useEffect(()=>{Promise.all([fetch("/api/external-accounts/categories",{cache:"no-store"}).then(r=>r.json()),fetch("/api/game-accounts/offers?type=individual&page=1",{cache:"no-store"}).then(r=>r.json()),fetchCmsSettings(["cms_game_accounts"])]).then(([c,o,cms])=>{if(c.success)setItems(c.data||[]);if(o.success)setOffers(o.data||[]);const raw=cms["cms_game_accounts"] as {gameTypes?:unknown}|undefined;if(raw&&Array.isArray(raw.gameTypes))setCmsGameTypes(raw.gameTypes as CmsGameType[])}).finally(()=>setLoading(false))},[]);
  // Loại game có dữ liệu thật, theo thứ tự CMS (nếu admin đã lưu) rồi tới
  // loại chưa có trong CMS theo thứ tự xuất hiện trong dữ liệu; loại bị
  // CMS ẩn (visible=false) thì không hiện. Loại chỉ có trong CMS mà không
  // có dữ liệu thật thì không hiện.
  const visibleGames = useMemo(() => {
    const real: string[] = [];
    for (const item of items) if (!real.includes(item.game)) real.push(item.game);
    const cmsOrder = cmsGameTypes.map((t) => t.id);
    const ordered = [...real].sort((a, b) => {
      const ia = cmsOrder.indexOf(a); const ib = cmsOrder.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return ordered.filter((g) => cmsGameTypes.find((t) => t.id === g)?.visible !== false);
  }, [items, cmsGameTypes]);
  const shownItems = gameFilter === "all" ? items : items.filter((item) => item.game === gameFilter);
  const countFor = (g: string) => items.filter((i) => i.game === g).length;
  return (
    <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Hero: nền trời sao (sáng xanh nhạt / tối xanh đậm theo theme) với
            tiêu đề + mô tả bên trái, các game đang bán (logo thật từ CMS,
            kèm số danh mục thật) bên phải; dải số liệu gọn thành 1 thanh
            duy nhất có vạch chia, thay cho 3 ô số liệu rời như trước. */}
        <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
          <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: ".8s" }} />
          <span aria-hidden className="meteor" style={{ right: "52%", animationDelay: "2.6s" }} />
          <span aria-hidden className="fx-star" style={{ top: "16%", right: "10%", fontSize: 14, animationDelay: ".4s" }} />
          <span aria-hidden className="fx-star" style={{ top: "64%", right: "34%", fontSize: 10, animationDelay: "1.5s" }} />
          <div className="stagger relative p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0 max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><Gamepad2 size={13} /> {t(lang, "gameacc.individual.badge")}</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]"><span className="fx-shimmer">{t(lang, "gameacc.individual.title")}</span></h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{t(lang, "gameacc.individual.sub")}</p>
              </div>
              {visibleGames.length > 0 && (
                <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col" aria-label={t(lang, "gameacc.pickGame")}>
                  {visibleGames.map((g) => {
                    const Icon = GAME_ICONS[g] ?? Gamepad2;
                    const logo = gameLogoUrl(g, cmsGameTypes);
                    return (
                      <div key={g} className="fx-lift flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]">
                        {logo ? (
                          <img src={logo} alt="" className="h-8 w-auto max-w-[120px] shrink-0 rounded-lg bg-white object-contain" />
                        ) : (
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={18} aria-hidden="true" /></span>
                        )}
                        <span className="min-w-0"><b className="block truncate text-sm font-black text-[var(--foreground)]">{gameLabel(g, cmsGameTypes)}</b><span className="block text-xs font-bold text-[var(--muted)]">{tf(lang, "gameacc.catsCount", { n: countFor(g) })}</span></span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <dl className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]">
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : items.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statCats")}</dt></div>
              <span aria-hidden className="hidden h-4 w-px bg-[var(--border-strong)] sm:block" />
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : offers.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statIndividual")}</dt></div>
              <span aria-hidden className="hidden h-4 w-px bg-[var(--border-strong)] sm:block" />
              <div className="flex items-baseline gap-1.5"><dd className="text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : visibleGames.length}</dd><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.statGames")}</dt></div>
            </dl>
          </div>
        </header>
        {loading ? (
          <div role="status" aria-label={t(lang, "gameacc.loadingCats")}>
            <div className="mt-7 flex flex-wrap gap-2">
              {Array.from({ length: 3 }, (_, i) => <div key={i} className="h-9 w-32 animate-pulse rounded-full bg-[var(--skeleton)]" />)}
            </div>
            <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => <div key={i} className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]"><div className="aspect-[16/10] animate-pulse bg-[var(--skeleton)]" /><div className="space-y-2 p-4"><div className="h-5 w-2/3 animate-pulse rounded-lg bg-[var(--skeleton)]" /><div className="h-4 w-full animate-pulse rounded-lg bg-[var(--skeleton)]" /></div></div>)}
            </div>
          </div>
        ) : (
          <>
            {/* Bộ chọn loại game: hàng pill nhỏ kiểu Chocode (Tất cả + từng game thật), kèm số danh mục thật. */}
            {visibleGames.length > 0 && (
              <section aria-label={t(lang, "gameacc.pickGame")} className="mt-7">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t(lang, "gameacc.pickGame")}>
                  <button
                    type="button"
                    onClick={() => setGameFilter("all")}
                    aria-pressed={gameFilter === "all"}
                    className={`fx-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${gameFilter === "all" ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-focus)] hover:text-[var(--foreground)]"}`}
                  >
                    <Gamepad2 size={16} aria-hidden="true" />
                    <span className="whitespace-nowrap">{t(lang, "gameacc.allGames")}</span>
                    <span className={`text-xs font-bold tabular-nums ${gameFilter === "all" ? "text-white/75" : "text-[var(--muted)]"}`}>({items.length})</span>
                  </button>
                  {visibleGames.map((g) => {
                    const Icon = GAME_ICONS[g] ?? Gamepad2;
                    const active = gameFilter === g;
                    const logo = gameLogoUrl(g, cmsGameTypes);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGameFilter(g)}
                        aria-pressed={active}
                        className={`fx-press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${active ? "border-[var(--primary)] bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--border-focus)] hover:text-[var(--foreground)]"}`}
                      >
                        {logo ? (
                          <img src={logo} alt="" className="h-[18px] w-auto max-w-[64px] shrink-0 rounded bg-white object-contain" />
                        ) : (
                          <Icon size={16} aria-hidden="true" />
                        )}
                        <span className="whitespace-nowrap">{gameLabel(g, cmsGameTypes)}</span>
                        <span className={`text-xs font-bold tabular-nums ${active ? "text-white/75" : "text-[var(--muted)]"}`}>({countFor(g)})</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {/* Danh mục: lưới thẻ — nhãn game nổi trên ảnh bìa, chân thẻ tách
                riêng bằng vạch kẻ (tên game trái, nút xem phải). */}
            {items.length > 0 && (
              <section className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.catsTitle")}</h2>
                  <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-black tabular-nums text-[var(--foreground)]">{tf(lang, "gameacc.catsCount", { n: shownItems.length })}</span>
                </div>
                {shownItems.length > 0 ? (
                  <div className="stagger mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {shownItems.map((item) => {
                      // Ảnh bìa: ảnh riêng của danh mục, rồi tới ảnh bìa của game (admin dán
                      // trong /admin/content), cuối cùng là icon mặc định như trước.
                      const cover = item.cover_image_url || gameCoverUrl(item.game, cmsGameTypes) || null;
                      return (
                      <Link key={item.id} href={`/store/acc-game/nguon/${item.slug}`} className="hub-card group flex flex-col overflow-hidden">
                        <div className="relative aspect-[16/10] overflow-hidden bg-[var(--background)]">
                          {cover ? (
                            <img src={cover} alt={item.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                          ) : (
                            <div className="grid size-full place-items-center"><Gamepad2 size={44} className="text-[var(--primary)]" /></div>
                          )}
                          <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 to-transparent" />
                          <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center truncate rounded-lg bg-[var(--surface)] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--foreground)] shadow-[var(--elevation-card)]">{gameLabel(item.game, cmsGameTypes)}</span>
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <h3 className="text-lg font-black leading-snug text-[var(--foreground)]">{item.title}</h3>
                          <p className="mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-[var(--muted)]">{item.description}</p>
                          <span className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-strong)] pt-3 text-sm font-black text-[var(--primary)]">{t(lang, "gameacc.viewAccounts")} <ArrowRight size={16} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5" /></span>
                        </div>
                      </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center text-sm font-bold text-[var(--muted)]">{t(lang, "gameacc.noCatForGame")}</p>
                )}
              </section>
            )}
            {/* Acc đăng bán riêng: từ danh sách hàng ngang chuyển thành lưới
                thẻ giống danh mục — ảnh trên, giá + nút xem chi tiết dưới,
                chip "Còn n acc" nổi trên ảnh khi có số lượng thật. */}
            {offers.length > 0 && (
              <section className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.individualOffers")}</h2>
                  <span className="rounded-full bg-[var(--secondary)] px-3 py-1 text-xs font-black tabular-nums text-[var(--foreground)]">{offers.length}</span>
                </div>
                <div className="stagger mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {offers.map((item) => (
                    <article key={item.id} className="hub-card group flex flex-col overflow-hidden">
                      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--background)]">
                        {item.banner_image_url ? (
                          <img src={item.banner_image_url} alt={item.title} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none" />
                        ) : (
                          <div className="grid size-full place-items-center"><Gamepad2 size={40} className="text-[var(--primary)]" /></div>
                        )}
                        {item.stock_count != null && <span className="absolute left-3 top-3 inline-flex items-center rounded-lg bg-[var(--surface)] px-2.5 py-1 text-[11px] font-black text-[var(--foreground)] shadow-[var(--elevation-card)]">{tf(lang, "gameacc.leftN", { n: item.stock_count })}</span>}
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="text-base font-black leading-snug text-[var(--foreground)]"><Link href={`/store/acc-game/${item.slug}`} className="outline-none focus-visible:underline focus-visible:underline-offset-2">{item.title}</Link></h3>
                        <p className="mt-1.5 line-clamp-2 min-h-10 flex-1 text-sm leading-5 text-[var(--muted)]">{item.description}</p>
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-strong)] pt-3">
                          <b className="text-lg font-black tabular-nums text-[var(--primary)]">{money(item.price_vnd)}</b>
                          <Link className="hub-btn-secondary fx-press !px-3 !py-1.5 !text-xs" href={`/store/acc-game/${item.slug}`}>{t(lang, "gameacc.viewDetail")} <ArrowRight size={14} /></Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {!items.length && !offers.length && (
              <div className="mt-7 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-9 text-center shadow-[var(--elevation-card)]">
                <Gamepad2 size={32} className="mx-auto text-[var(--primary)]" />
                <p className="mt-3 font-bold">{t(lang, "gameacc.noCats")}</p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
