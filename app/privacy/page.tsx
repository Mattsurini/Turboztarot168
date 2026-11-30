import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว",
  description: "นโยบายความเป็นส่วนตัวและการจัดการข้อมูลของ Turboztarot",
};

export default function PrivacyPage() {
  return (
    <>
      <section className="hero hero--page">
        <div className="halo"></div>
        <p className="hero__eyebrow">ข้อมูลของคุณ</p>
        <h1 className="display-latin" style={{ fontSize: 64 }}>
          นโยบายความเป็นส่วนตัว
        </h1>
        <p className="hero__sub" style={{ maxWidth: 720 }}>
          เราเก็บข้อมูลเท่าที่จำเป็น เพื่อการให้บริการและการนัดหมายเท่านั้น
        </p>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="info">
            <div className="info__card">
              <ol className="terms">
                <li>
                  <strong>ข้อมูลที่เราเก็บ</strong>
                  <br />
                  การจองคิวดูดวงจะเกิดขึ้นผ่าน LINE และข้อมูลที่คุณส่ง (ชื่อเล่น บริการ วันที่ และเวลา)
                  จะถูกเก็บไว้เพื่อการนัดหมายเท่านั้น หน้าดูดวงพื้นฐาน (/fortune) เก็บวันเกิด เพศ และเวลาที่คุณเลือก
                  ไว้ในเบราว์เซอร์ของคุณ (localStorage) เพื่อไม่ต้องกรอกซ้ำ และไม่ได้ส่งข้อมูลนี้ไปยังเซิร์ฟเวอร์
                  คุณสามารถลบได้โดยล้างข้อมูลเว็บไซต์ในเบราว์เซอร์
                </li>
                <li>
                  <strong>ข้อมูลคิวและปฏิทิน</strong>
                  <br />
                  การจองคิวทำผ่าน LINE เมื่อพี่หมอตอบกลับแล้วคิวจะได้รับการยืนยัน
                  เราไม่เปิดเผยชื่อ รายละเอียด หรือข้อมูลส่วนตัวของลูกดวงรายอื่น
                </li>
                <li>
                  <strong>ข้อมูลการสนทนาบน LINE</strong>
                  <br />
                  การสนทนาบน LINE เป็นความลับระหว่างคุณกับพี่หมอ และจะถูกใช้เพื่อการนัดหมายและให้บริการเท่านั้น
                </li>
                <li>
                  <strong>ข้อจำกัด</strong>
                  <br />
                  การดูดวงเป็นการให้แนวทางและความบันเทิง ไม่ใช่การรับประกันผลลัพธ์ใด ๆ
                </li>
                <li>
                  <strong>ติดต่อ</strong>
                  <br />
                  หากมีคำถามเกี่ยวกับความเป็นส่วนตัว สามารถติดต่อผ่าน LINE Official Account ของเรา
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
